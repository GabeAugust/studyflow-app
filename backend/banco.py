"""Banco de dados do StudyFlow: Postgres (Neon) com DATABASE_URL, senão SQLite.

Por enquanto só a exclusão da lista de espera usa o banco.
"""
import logging
import os
import sqlite3
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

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


class EmailRepetido(Exception):
    """Já existe uma conta com este e-mail."""


class BancoIndisponivel(Exception):
    """O banco não existe ou não responde. Nunca leva detalhes do erro."""


_tabelas_prontas = False

registro = logging.getLogger("uvicorn.error")


def falhou(erro):
    """Anota só o TIPO do erro (a mensagem pode ter endereço do banco) e levanta 503."""
    global _tabelas_prontas
    _tabelas_prontas = False  # confere as tabelas de novo no próximo pedido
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
        conn.execute("PRAGMA foreign_keys = ON")  # o SQLite deixa isso desligado por padrão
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


def criar_tabelas():
    """Cria as tabelas do app se ainda não existirem (nunca apaga dados).

    Se o banco estiver fora do ar, levanta BancoIndisponivel e tenta de novo no próximo pedido.
    """
    global _tabelas_prontas
    if _tabelas_prontas:
        return
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        # A chave automática muda de sintaxe entre os bancos.
        chave = "BIGSERIAL PRIMARY KEY" if conn.postgres else "INTEGER PRIMARY KEY AUTOINCREMENT"
        conn.execute(f"""
            CREATE TABLE IF NOT EXISTS usuarios (
                id {chave},
                nome TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                senha_hash TEXT NOT NULL,
                criado_em TEXT NOT NULL
            )""")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS sessoes_usuario (
                hash TEXT PRIMARY KEY,
                usuario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
                vence_em TEXT NOT NULL
            )""")
        # Erros de senha: só o SHA-256 do e-mail e a hora. Sem e-mail, IP ou dados do navegador.
        conn.execute("""
            CREATE TABLE IF NOT EXISTS tentativas_login (
                chave TEXT NOT NULL,
                feito_em TEXT NOT NULL
            )""")
        # Matérias de cada pessoa. Apagar a conta apaga as matérias (CASCADE).
        conn.execute(f"""
            CREATE TABLE IF NOT EXISTS materias (
                id {chave},
                usuario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
                nome TEXT NOT NULL,
                tipo TEXT NOT NULL,
                cor TEXT NOT NULL,
                criado_em TEXT NOT NULL
            )""")
        # Metas da semana. Apagar a matéria ou a conta apaga as metas (CASCADE).
        # semana = a segunda-feira (AAAA-MM-DD). Meta de tempo usa alvo_min; meta de tarefa usa descricao.
        conn.execute(f"""
            CREATE TABLE IF NOT EXISTS metas (
                id {chave},
                usuario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
                materia_id BIGINT NOT NULL REFERENCES materias (id) ON DELETE CASCADE,
                semana TEXT NOT NULL,
                tipo TEXT NOT NULL,
                alvo_min INTEGER,
                descricao TEXT,
                concluida INTEGER NOT NULL DEFAULT 0,
                criado_em TEXT NOT NULL
            )""")
        # Tempo livre por dia da semana (minutos): uma linha por pessoa.
        conn.execute("""
            CREATE TABLE IF NOT EXISTS tempo_livre (
                usuario_id BIGINT PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
                seg INTEGER NOT NULL, ter INTEGER NOT NULL, qua INTEGER NOT NULL, qui INTEGER NOT NULL,
                sex INTEGER NOT NULL, sab INTEGER NOT NULL, dom INTEGER NOT NULL
            )""")
        # Registros de estudo. dia = AAAA-MM-DD. Não apontam para meta (apagar meta não apaga registro).
        conn.execute(f"""
            CREATE TABLE IF NOT EXISTS registros (
                id {chave},
                usuario_id BIGINT NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
                materia_id BIGINT NOT NULL REFERENCES materias (id) ON DELETE CASCADE,
                minutos INTEGER NOT NULL,
                dia TEXT NOT NULL,
                criado_em TEXT NOT NULL
            )""")
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()
    _tabelas_prontas = True


def data_em_brasilia(instante):
    """A data (no horário de Brasília) de um instante em UTC."""
    return instante.astimezone(ZoneInfo("America/Sao_Paulo")).date()


def hoje():
    """Data de hoje em Brasília. No computador, STUDYFLOW_HOJE=AAAA-MM-DD fixa o dia (para testes).
    Com VERCEL definida, essa variável é ignorada."""
    fixa = os.environ.get("STUDYFLOW_HOJE")
    if fixa and not os.environ.get("VERCEL"):
        try:
            return date.fromisoformat(fixa)
        except ValueError:
            pass  # data mal escrita: usa o dia de verdade
    return data_em_brasilia(datetime.now(timezone.utc))


def semana_atual():
    """(segunda, domingo) da semana de hoje, como texto AAAA-MM-DD."""
    d = hoje()
    segunda = d - timedelta(days=d.weekday())  # weekday(): segunda = 0
    return segunda.isoformat(), (segunda + timedelta(days=6)).isoformat()


def semana_anterior():
    """Segunda-feira da semana passada (AAAA-MM-DD)."""
    segunda = date.fromisoformat(semana_atual()[0]) - timedelta(days=7)
    return segunda.isoformat()


def agora():
    """Data e hora de agora, em UTC, como texto."""
    return datetime.now(timezone.utc).isoformat()


def criar_usuario(nome, email, senha_hash):
    """Cria a conta e devolve o id. Levanta EmailRepetido se o e-mail já existe."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            "INSERT INTO usuarios (nome, email, senha_hash, criado_em) VALUES (?, ?, ?, ?) RETURNING id",
            (nome, email, senha_hash, agora()),
        )
        id_novo = cur.fetchone()[0]
        conn.commit()
        return id_novo
    except Exception as e:
        # SQLite: IntegrityError. Postgres: UniqueViolation (código 23505). Só o e-mail é único.
        if isinstance(e, sqlite3.IntegrityError) or getattr(e, "sqlstate", None) == "23505":
            raise EmailRepetido() from None
        falhou(e)
    finally:
        conn.close()


def criar_sessao_usuario(hash_sessao, usuario_id, vence_em):
    """Guarda a sessão: só o hash do cookie, nunca o valor."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        conn.execute(
            "INSERT INTO sessoes_usuario (hash, usuario_id, vence_em) VALUES (?, ?, ?)",
            (hash_sessao, usuario_id, vence_em),
        )
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def usuario_da_sessao(hash_sessao):
    """Devolve (id, nome, email) de quem tem essa sessão, ou None.
    Sessão vencida é apagada aqui, quando aparece."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        linha = conn.execute(
            """SELECT u.id, u.nome, u.email, s.vence_em
               FROM sessoes_usuario s JOIN usuarios u ON u.id = s.usuario_id
               WHERE s.hash = ?""",
            (hash_sessao,),
        ).fetchone()
        if linha is None:
            return None
        if datetime.fromisoformat(linha[3]) <= datetime.now(timezone.utc):
            conn.execute("DELETE FROM sessoes_usuario WHERE hash = ?", (hash_sessao,))
            conn.commit()
            return None
        return linha[:3]
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_sessao_usuario(hash_sessao):
    """Apaga a sessão (sem erro se ela não existir)."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        conn.execute("DELETE FROM sessoes_usuario WHERE hash = ?", (hash_sessao,))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_usuario(usuario_id):
    """Apaga a conta. O banco apaga o resto em cascata (sessões, matérias, metas, tempo livre, registros)."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        conn.execute("DELETE FROM usuarios WHERE id = ?", (usuario_id,))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def usuario_por_email(email):
    """Devolve (id, nome, email, senha_hash) da conta com esse e-mail, ou None."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        return conn.execute(
            "SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ?", (email,)
        ).fetchone()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def erros_de_login(chave, minutos=15):
    """Apaga as tentativas com mais de 15 minutos (de todos) e conta as dessa chave."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        limite = (datetime.now(timezone.utc) - timedelta(minutes=minutos)).isoformat()
        conn.execute("DELETE FROM tentativas_login WHERE feito_em < ?", (limite,))
        conn.commit()
        return conn.execute("SELECT COUNT(*) FROM tentativas_login WHERE chave = ?", (chave,)).fetchone()[0]
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def registrar_erro_de_login(chave):
    """Grava uma senha errada (só o hash do e-mail e a hora)."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        conn.execute("INSERT INTO tentativas_login (chave, feito_em) VALUES (?, ?)", (chave, agora()))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_erros_de_login(chave):
    """Apaga as tentativas dessa chave (depois de uma entrada com sucesso)."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        conn.execute("DELETE FROM tentativas_login WHERE chave = ?", (chave,))
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


# --- Matérias. Toda consulta filtra por usuario_id (dono dos dados). ---

def listar_materias(usuario_id):
    """Matérias da pessoa, da mais antiga para a mais nova."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        return conn.execute(
            "SELECT id, nome, tipo, cor FROM materias WHERE usuario_id = ? ORDER BY id", (usuario_id,)
        ).fetchall()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def criar_materia(usuario_id, nome, tipo, cor):
    """Cria a matéria e devolve o id."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            "INSERT INTO materias (usuario_id, nome, tipo, cor, criado_em) VALUES (?, ?, ?, ?, ?) RETURNING id",
            (usuario_id, nome, tipo, cor, agora()),
        )
        id_novo = cur.fetchone()[0]
        conn.commit()
        return id_novo
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def editar_materia(usuario_id, materia_id, nome, tipo, cor):
    """True se a matéria é dessa pessoa e foi editada; False se não existe ou é de outra."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            "UPDATE materias SET nome = ?, tipo = ?, cor = ? WHERE id = ? AND usuario_id = ? RETURNING id",
            (nome, tipo, cor, materia_id, usuario_id),
        )
        achou = cur.fetchone() is not None
        conn.commit()
        return achou
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_materia(usuario_id, materia_id):
    """True se a matéria era dessa pessoa e foi apagada; False se não existe ou é de outra."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            "DELETE FROM materias WHERE id = ? AND usuario_id = ? RETURNING id", (materia_id, usuario_id)
        )
        achou = cur.fetchone() is not None
        conn.commit()
        return achou
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


# --- Metas. Toda consulta filtra por usuario_id e só enxerga a semana atual. ---

def select_meta():
    """SELECT das metas. Colunas: id, materia_id, nome e cor da matéria, tipo, alvo_min, descricao,
    concluida e feito (soma dos minutos registrados nessa matéria de segunda a domingo da semana atual).
    As datas vêm de banco.semana_atual(), nunca do usuário."""
    inicio, fim = semana_atual()
    return f"""
    SELECT m.id, m.materia_id, ma.nome, ma.cor, m.tipo, m.alvo_min, m.descricao, m.concluida,
           (SELECT COALESCE(SUM(r.minutos), 0) FROM registros r
             WHERE r.usuario_id = m.usuario_id AND r.materia_id = m.materia_id
               AND r.dia >= '{inicio}' AND r.dia <= '{fim}') AS feito
    FROM metas m JOIN materias ma ON ma.id = m.materia_id AND ma.usuario_id = m.usuario_id
    """


def listar_metas(usuario_id):
    """Metas da semana atual, da mais antiga para a mais nova."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        return conn.execute(
            select_meta() + " WHERE m.usuario_id = ? AND m.semana = ? ORDER BY m.id",
            (usuario_id, semana_atual()[0]),
        ).fetchall()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def buscar_meta(usuario_id, meta_id):
    """Uma meta da semana atual dessa pessoa, ou None."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        return conn.execute(
            select_meta() + " WHERE m.usuario_id = ? AND m.semana = ? AND m.id = ?",
            (usuario_id, semana_atual()[0], meta_id),
        ).fetchone()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def criar_meta(usuario_id, materia_id, tipo, alvo_min, descricao):
    """Cria a meta na semana atual e devolve o id. Devolve None se a matéria não é dessa pessoa."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        # O SELECT só devolve linha se a matéria for do usuário: assim nada é criado por engano.
        cur = conn.execute(
            """INSERT INTO metas (usuario_id, materia_id, semana, tipo, alvo_min, descricao, concluida, criado_em)
               SELECT ?, id, ?, ?, ?, ?, 0, ? FROM materias WHERE id = ? AND usuario_id = ?
               RETURNING id""",
            (usuario_id, semana_atual()[0], tipo, alvo_min, descricao, agora(), materia_id, usuario_id),
        )
        linha = cur.fetchone()
        conn.commit()
        return linha[0] if linha else None
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def editar_meta(usuario_id, meta_id, materia_id, tipo, alvo_min, descricao):
    """True se a meta (da semana atual) e a matéria são dessa pessoa e a meta foi editada.
    A marcação de concluída fica se a meta continua tarefa; se virou tempo, volta a 0."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            """UPDATE metas SET materia_id = ?, tipo = ?, alvo_min = ?, descricao = ?,
                      concluida = CASE WHEN ? = 'tarefa' THEN concluida ELSE 0 END
               WHERE id = ? AND usuario_id = ? AND semana = ?
                 AND EXISTS (SELECT 1 FROM materias WHERE id = ? AND usuario_id = ?)
               RETURNING id""",
            (materia_id, tipo, alvo_min, descricao, tipo,
             meta_id, usuario_id, semana_atual()[0], materia_id, usuario_id),
        )
        achou = cur.fetchone() is not None
        conn.commit()
        return achou
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def marcar_meta(usuario_id, meta_id, concluida):
    """Marca ou desmarca uma meta de tarefa da semana atual. True se achou."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            "UPDATE metas SET concluida = ? WHERE id = ? AND usuario_id = ? AND semana = ? AND tipo = 'tarefa' RETURNING id",
            (1 if concluida else 0, meta_id, usuario_id, semana_atual()[0]),
        )
        achou = cur.fetchone() is not None
        conn.commit()
        return achou
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_meta(usuario_id, meta_id):
    """True se a meta (da semana atual) era dessa pessoa e foi apagada."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            "DELETE FROM metas WHERE id = ? AND usuario_id = ? AND semana = ? RETURNING id",
            (meta_id, usuario_id, semana_atual()[0]),
        )
        achou = cur.fetchone() is not None
        conn.commit()
        return achou
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def repetir_metas(usuario_id):
    """Copia as metas da semana passada para a atual, tudo numa transação só.
    Devolve None se a semana passada não tem metas; senão, quantas foram copiadas."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        # Trava por pessoa (só no Postgres): se dois pedidos da mesma pessoa chegam juntos,
        # o segundo espera o primeiro terminar. Aí o NOT EXISTS já enxerga as cópias e não duplica.
        # Outras pessoas não esperam. No SQLite, a gravação já é uma de cada vez.
        if conn.postgres:
            conn.execute("SELECT id FROM usuarios WHERE id = ? FOR UPDATE", (usuario_id,))
        atual = semana_atual()[0]
        passadas = conn.execute(
            "SELECT materia_id, tipo, alvo_min, descricao FROM metas WHERE usuario_id = ? AND semana = ? ORDER BY id",
            (usuario_id, semana_anterior()),
        ).fetchall()
        if not passadas:
            conn.commit()
            return None
        copiadas = 0
        for materia_id, tipo, alvo_min, descricao in passadas:
            # Tarefa entra desmarcada (concluida = 0). Só insere se ainda não existe meta igual nesta semana.
            cur = conn.execute(
                """INSERT INTO metas (usuario_id, materia_id, semana, tipo, alvo_min, descricao, concluida, criado_em)
                   SELECT ?, ?, ?, ?, ?, ?, 0, ?
                   WHERE NOT EXISTS (
                       SELECT 1 FROM metas WHERE usuario_id = ? AND semana = ? AND materia_id = ? AND tipo = ?
                         AND COALESCE(alvo_min, -1) = COALESCE(?, -1)
                         AND COALESCE(descricao, '') = COALESCE(?, ''))
                   RETURNING id""",
                (usuario_id, materia_id, atual, tipo, alvo_min, descricao, agora(),
                 usuario_id, atual, materia_id, tipo, alvo_min, descricao),
            )
            if cur.fetchone() is not None:
                copiadas += 1
        conn.commit()
        return copiadas
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


# --- Dias com registro (para a sequência). ---

def dias_com_registro(usuario_id, hoje_iso):
    """Os dias distintos (texto AAAA-MM-DD) em que a pessoa registrou estudo, até hoje. Todo o histórico."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        linhas = conn.execute(
            "SELECT DISTINCT dia FROM registros WHERE usuario_id = ? AND dia <= ?", (usuario_id, hoje_iso)
        ).fetchall()
        return [l[0] for l in linhas]
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


# --- Tempo livre. Sempre pelo usuario_id da sessão. ---

def ler_tempo_livre(usuario_id):
    """Os 7 valores (seg a dom) como lista, ou None se a pessoa nunca salvou."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        linha = conn.execute(
            "SELECT seg, ter, qua, qui, sex, sab, dom FROM tempo_livre WHERE usuario_id = ?", (usuario_id,)
        ).fetchone()
        return list(linha) if linha else None
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def salvar_tempo_livre(usuario_id, dias):
    """Grava os 7 valores. Se a pessoa já tinha, troca (upsert: roda igual no SQLite e no Postgres)."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        conn.execute(
            """INSERT INTO tempo_livre (usuario_id, seg, ter, qua, qui, sex, sab, dom)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT (usuario_id) DO UPDATE SET
                 seg = excluded.seg, ter = excluded.ter, qua = excluded.qua, qui = excluded.qui,
                 sex = excluded.sex, sab = excluded.sab, dom = excluded.dom""",
            (usuario_id, *dias),
        )
        conn.commit()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


# --- Registros de estudo. Toda consulta filtra por usuario_id. ---

SELECT_REGISTRO = """
    SELECT r.id, r.materia_id, ma.nome, ma.cor, r.minutos, r.dia
    FROM registros r JOIN materias ma ON ma.id = r.materia_id AND ma.usuario_id = r.usuario_id
"""


def listar_registros(usuario_id):
    """Registros de hoje e dos 6 dias anteriores, do mais novo para o mais antigo."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        hoje_ = hoje()
        primeiro = (hoje_ - timedelta(days=6)).isoformat()
        return conn.execute(
            SELECT_REGISTRO + " WHERE r.usuario_id = ? AND r.dia >= ? AND r.dia <= ? ORDER BY r.dia DESC, r.id DESC",
            (usuario_id, primeiro, hoje_.isoformat()),
        ).fetchall()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def buscar_registro(usuario_id, registro_id):
    """Um registro dessa pessoa, ou None."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        return conn.execute(
            SELECT_REGISTRO + " WHERE r.usuario_id = ? AND r.id = ?", (usuario_id, registro_id)
        ).fetchone()
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def criar_registro(usuario_id, materia_id, minutos, dia, concluir_meta_id):
    """Grava o registro e, se pedido, marca a meta de tarefa como concluída, tudo numa transação só.
    Devolve (resultado, id): resultado é "ok", "nao_encontrado" (404) ou "meta_invalida" (422).
    Se algo der errado, nada é gravado."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        # A matéria precisa ser dessa pessoa.
        materia = conn.execute(
            "SELECT id FROM materias WHERE id = ? AND usuario_id = ?", (materia_id, usuario_id)
        ).fetchone()
        if materia is None:
            conn.commit()
            return "nao_encontrado", None
        if concluir_meta_id is not None:
            # A meta precisa ser dessa pessoa e da semana atual (senão 404)...
            meta = conn.execute(
                "SELECT materia_id, tipo FROM metas WHERE id = ? AND usuario_id = ? AND semana = ?",
                (concluir_meta_id, usuario_id, semana_atual()[0]),
            ).fetchone()
            if meta is None:
                conn.commit()
                return "nao_encontrado", None
            # ...e ser tarefa da mesma matéria (senão 422).
            if meta[1] != "tarefa" or meta[0] != materia_id:
                conn.commit()
                return "meta_invalida", None
        cur = conn.execute(
            "INSERT INTO registros (usuario_id, materia_id, minutos, dia, criado_em) VALUES (?, ?, ?, ?, ?) RETURNING id",
            (usuario_id, materia_id, minutos, dia, agora()),
        )
        novo_id = cur.fetchone()[0]
        if concluir_meta_id is not None:
            cur = conn.execute(
                "UPDATE metas SET concluida = 1 WHERE id = ? AND usuario_id = ? AND semana = ? AND tipo = 'tarefa' RETURNING id",
                (concluir_meta_id, usuario_id, semana_atual()[0]),
            )
            if cur.fetchone() is None:  # a meta sumiu no meio do caminho: desfaz tudo
                conn.rollback()
                return "nao_encontrado", None
        conn.commit()
        return "ok", novo_id
    except Exception as e:
        falhou(e)
    finally:
        conn.close()


def apagar_registro(usuario_id, registro_id):
    """True se o registro era dessa pessoa e foi apagado. Não desmarca tarefa."""
    criar_tabelas()
    conn = abrir(os.environ.get("DATABASE_URL"))
    try:
        cur = conn.execute(
            "DELETE FROM registros WHERE id = ? AND usuario_id = ? RETURNING id", (registro_id, usuario_id)
        )
        achou = cur.fetchone() is not None
        conn.commit()
        return achou
    except Exception as e:
        falhou(e)
    finally:
        conn.close()
