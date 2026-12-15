"""Banco de dados do StudyFlow: Postgres (Neon) com DATABASE_URL, senão SQLite."""
import hashlib
import logging
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

# O banco fica ao lado deste arquivo, não importa de onde o comando roda.
CAMINHO = Path(__file__).resolve().parent / "studyflow.db"

TABELA = """
CREATE TABLE IF NOT EXISTS inscritos (
    email TEXT PRIMARY KEY,
    criado_em TEXT NOT NULL,
    origem TEXT NOT NULL DEFAULT 'direto',
    codigo TEXT UNIQUE,
    convidado_por TEXT REFERENCES inscritos (codigo) ON DELETE SET NULL,
    resposta TEXT
)
"""


class EmailRepetido(Exception):
    """O e-mail já está na lista."""


class BancoIndisponivel(Exception):
    """O banco não existe ou não responde. Nunca leva detalhes do erro."""


_tabela_pronta = False

registro = logging.getLogger("uvicorn.error")


def falhou(erro):
    """Anota só o TIPO do erro (a mensagem pode ter endereço do banco) e levanta 503."""
    global _tabela_pronta
    _tabela_pronta = False  # confere a tabela de novo no próximo pedido
    registro.warning("banco indisponivel (%s)", type(erro).__name__)
    raise BancoIndisponivel() from None


class Conexao:
    """Esconde a diferença entre os bancos. O SQL é escrito com '?' nos dois."""

    def __init__(self, conn, postgres):
        self.conn = conn
        self.postgres = postgres

    def execute(self, sql, params=()):
        if self.postgres:
            sql = sql.replace("?", "%s")  # o Postgres usa %s no lugar de ?
        return self.conn.execute(sql, params)

    def commit(self):
        self.conn.commit()

    def close(self):
        self.conn.close()


def conectar():
    """Abre uma conexão. Quem chamou precisa fechar no fim do pedido."""
    url = os.environ.get("DATABASE_URL")
    if not url and os.environ.get("VERCEL"):
        # Na Vercel, arquivo é temporário: recusar é melhor que perder inscrição em silêncio.
        registro.warning("banco indisponivel (sem DATABASE_URL na Vercel)")
        raise BancoIndisponivel()
    try:
        if url:
            import psycopg  # só é preciso quando há DATABASE_URL

            # prepare_threshold=None: a conexão do Neon é compartilhada.
            # connect_timeout=5: o visitante não espera mais que 5 segundos.
            return Conexao(psycopg.connect(url, prepare_threshold=None, connect_timeout=5), True)
        conn = sqlite3.connect(CAMINHO, timeout=10)
        conn.execute("PRAGMA foreign_keys = ON")  # o SQLite deixa isso desligado por padrão
        return Conexao(conn, False)
    except Exception as e:
        falhou(e)


def e_conflito_do_email(erro):
    """Diz se o erro é só de e-mail repetido (e não de outra restrição)."""
    if isinstance(erro, sqlite3.IntegrityError):
        return "inscritos.email" in str(erro)
    # Postgres: UniqueViolation traz o nome da restrição (chave primária).
    return getattr(getattr(erro, "diag", None), "constraint_name", None) == "inscritos_pkey"



def criar_tabela():
    """Cria a tabela se ainda não existir (não apaga dados).

    Se o banco estiver fora do ar, levanta BancoIndisponivel e tenta de novo no próximo pedido.
    """
    global _tabela_pronta
    if _tabela_pronta:
        return
    conn = conectar()
    try:
        conn.execute(TABELA)
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()
    _tabela_pronta = True


def codigo_da_chave(chave):
    """Código público do convite: 16 primeiros caracteres do SHA-256 da chave."""
    return hashlib.sha256(chave.encode()).hexdigest()[:16]


def inserir_inscrito(email, codigo, origem="direto", convite=None):
    """Salva o e-mail e o código (nunca a chave). Levanta EmailRepetido só se o conflito for no e-mail.

    origem: "direto", "linkedin" ou "instagram". convite: código de quem convidou (ou None).
    Se o convite existir, a origem vira "indicacao". Se não existir, é ignorado.
    """
    criar_tabela()
    agora = datetime.now(timezone.utc).isoformat()  # data e hora em UTC
    conn = conectar()
    try:
        # Um só comando: procura o convite e grava junto. Assim, se o convite for apagado
        # um instante depois, a inscrição não falha (e nunca aponta para um código que sumiu).
        conn.execute(
            """INSERT INTO inscritos (email, criado_em, codigo, origem, convidado_por)
               SELECT CAST(? AS TEXT), CAST(? AS TEXT), CAST(? AS TEXT),
                      CASE WHEN c.codigo IS NULL THEN CAST(? AS TEXT) ELSE 'indicacao' END,
                      c.codigo
               FROM (SELECT CAST(? AS TEXT) AS procurado) p
               LEFT JOIN inscritos c ON c.codigo = p.procurado""",
            (email, agora, codigo, origem, convite),
        )
        conn.commit()
    except Exception as e:
        # Só o conflito do e-mail é "repetido". Qualquer outro erro vira 503.
        if type(e).__name__ in ("IntegrityError", "UniqueViolation") and e_conflito_do_email(e):
            raise EmailRepetido() from None
        falhou(e)
    finally:
        conn.close()


def contar_inscritos():
    criar_tabela()
    conn = conectar()
    try:
        return conn.execute("SELECT COUNT(*) FROM inscritos").fetchone()[0]
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_inscrito(email):
    """Apaga só a linha desse e-mail (se existir). Quem foi convidado fica na lista:
    o banco zera `convidado_por` deles (ON DELETE SET NULL) e a origem continua "indicacao"."""
    criar_tabela()
    conn = conectar()
    try:
        conn.execute("DELETE FROM inscritos WHERE email = ?", (email,))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()
