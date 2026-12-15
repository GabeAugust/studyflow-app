"""Banco de dados do StudyFlow: Postgres (Neon) com DATABASE_URL, senão SQLite."""
import hashlib
import logging
import os
import sqlite3
from datetime import datetime, timedelta, timezone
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


# Sessões do painel: só o SHA-256 do valor do cookie e o vencimento (UTC).
TABELA_SESSOES = """
CREATE TABLE IF NOT EXISTS sessoes (
    hash TEXT PRIMARY KEY,
    vence_em TEXT NOT NULL
)
"""


# Senhas erradas do painel: só a hora (UTC). Sem IP, sem cookie, sem dado de quem tentou.
TABELA_TENTATIVAS = """
CREATE TABLE IF NOT EXISTS tentativas (
    feito_em TEXT NOT NULL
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
        conn.execute(TABELA_SESSOES)
        conn.execute(TABELA_TENTATIVAS)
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


def total_de_convites(codigo):
    """Quantos inscritos entraram pelo convite desse código.
    Devolve None se o código não está na lista (por exemplo, a pessoa apagou os dados)."""
    criar_tabela()
    conn = conectar()
    try:
        linha = conn.execute(
            """SELECT i.codigo,
                      (SELECT COUNT(*) FROM inscritos f WHERE f.convidado_por = i.codigo)
               FROM inscritos i WHERE i.codigo = ?""",
            (codigo,),
        ).fetchone()
        return None if linha is None else linha[1]
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def codigo_existe(codigo):
    """True se o código é de alguém que está na lista."""
    criar_tabela()
    conn = conectar()
    try:
        linha = conn.execute("SELECT 1 FROM inscritos WHERE codigo = ?", (codigo,)).fetchone()
        return linha is not None
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def guardar_resposta(codigo, resposta):
    """Grava (ou troca) a resposta de quem tem esse código.
    Devolve False se o código não está na lista."""
    criar_tabela()
    conn = conectar()
    try:
        cur = conn.execute("UPDATE inscritos SET resposta = ? WHERE codigo = ?", (resposta, codigo))
        conn.commit()
        return cur.rowcount > 0
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def criar_sessao(hash_sessao, vence_em):
    """Guarda a sessão (só o hash). Apaga só as vencidas há mais de 7 dias (a vida do cookie),
    para a API ainda saber dizer "acesso terminou" depois que a sessão vence."""
    criar_tabela()
    conn = conectar()
    try:
        limite = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
        conn.execute("DELETE FROM sessoes WHERE vence_em < ?", (limite,))
        conn.execute("INSERT INTO sessoes (hash, vence_em) VALUES (?, ?)", (hash_sessao, vence_em))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_sessao(hash_sessao):
    """Apaga a sessão. Sem erro se ela não existir."""
    criar_tabela()
    conn = conectar()
    try:
        conn.execute("DELETE FROM sessoes WHERE hash = ?", (hash_sessao,))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def erros_recentes(minutos=15):
    """Apaga as tentativas com mais de 15 minutos e conta as que sobraram."""
    criar_tabela()
    conn = conectar()
    try:
        limite = (datetime.now(timezone.utc) - timedelta(minutes=minutos)).isoformat()
        conn.execute("DELETE FROM tentativas WHERE feito_em < ?", (limite,))
        conn.commit()
        return conn.execute("SELECT COUNT(*) FROM tentativas").fetchone()[0]
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def registrar_erro():
    """Anota uma senha errada (só a hora)."""
    criar_tabela()
    conn = conectar()
    try:
        conn.execute("INSERT INTO tentativas (feito_em) VALUES (?)", (datetime.now(timezone.utc).isoformat(),))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def vencimento_da_sessao(hash_sessao):
    """Quando a sessão vence (texto UTC), ou None se ela não existe."""
    criar_tabela()
    conn = conectar()
    try:
        linha = conn.execute("SELECT vence_em FROM sessoes WHERE hash = ?", (hash_sessao,)).fetchone()
        return None if linha is None else linha[0]
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def dados_do_painel():
    """Linhas para o painel: (criado_em, origem, convidado_por, resposta). Sem e-mail nem código."""
    criar_tabela()
    conn = conectar()
    try:
        return conn.execute("SELECT criado_em, origem, convidado_por, resposta FROM inscritos").fetchall()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()
