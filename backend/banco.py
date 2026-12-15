"""Banco de dados do StudyFlow: Postgres (Neon) com DATABASE_URL, senão SQLite.

Por enquanto só a exclusão da lista de espera usa o banco.
"""
import logging
import os
import sqlite3
from pathlib import Path

# O banco fica ao lado deste arquivo, não importa de onde o comando roda.
CAMINHO = Path(__file__).resolve().parent / "studyflow.db"

# Tabela antiga da lista de espera (só usada quando não há LISTA_DATABASE_URL).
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


class BancoIndisponivel(Exception):
    """O banco não existe ou não responde. Nunca leva detalhes do erro."""


registro = logging.getLogger("uvicorn.error")


def falhou(erro):
    """Anota só o TIPO do erro (a mensagem pode ter endereço do banco) e levanta 503."""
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


def abrir(url):
    """Abre uma conexão. url vazia = SQLite local. Quem chamou precisa fechar no fim."""
    if not url and os.environ.get("VERCEL"):
        # Na Vercel, arquivo é temporário: recusar é melhor que perder dado em silêncio.
        registro.warning("banco indisponivel (sem DATABASE_URL na Vercel)")
        raise BancoIndisponivel()
    try:
        if url and url.startswith(("postgres://", "postgresql://")):
            import psycopg  # só é preciso com banco Postgres

            # prepare_threshold=None: a conexão do Neon é compartilhada.
            # connect_timeout=5: o visitante não espera mais que 5 segundos.
            return Conexao(psycopg.connect(url, prepare_threshold=None, connect_timeout=5), True)
        # Sem endereço: o SQLite do app. Com um caminho (só em testes): esse arquivo SQLite.
        conn = sqlite3.connect(url or CAMINHO, timeout=10)
        return Conexao(conn, False)
    except Exception as e:
        falhou(e)


def apagar_inscrito(email):
    """Apaga só a linha desse e-mail (se existir), sem erro se não existir.

    Com LISTA_DATABASE_URL, apaga no banco da lista e não cria tabela lá.
    Sem ela, usa a tabela inscritos do banco do app (criada se faltar).
    """
    lista = os.environ.get("LISTA_DATABASE_URL")
    conn = abrir(lista or os.environ.get("DATABASE_URL"))
    try:
        if not lista:
            conn.execute(TABELA)
        conn.execute("DELETE FROM inscritos WHERE email = ?", (email,))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()
