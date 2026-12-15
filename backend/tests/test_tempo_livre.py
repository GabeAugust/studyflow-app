"""Testes do tempo livre. Rodam no SQLite, num banco temporário (não mexem no studyflow.db).

Como rodar (dentro de backend/):  .venv/bin/python -m unittest discover -s tests
"""
import http.client
import json
import os
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Garante SQLite local e sem modo Vercel, não importa o ambiente de quem roda.
for nome in ("DATABASE_URL", "LISTA_DATABASE_URL", "VERCEL"):
    os.environ.pop(nome, None)

import uvicorn  # noqa: E402

import banco  # noqa: E402
import main  # noqa: E402

PORTA = 8765
SENHA = "teste-" + os.urandom(6).hex()  # sorteada na hora: nenhuma senha fica no código


def pedir(metodo, caminho, corpo=None, cookie=None, bruto=None, tipo="application/json"):
    """Faz um pedido à API e devolve (status, json ou None, cabeçalhos)."""
    cab = {}
    if tipo:
        cab["Content-Type"] = tipo
    if cookie:
        cab["Cookie"] = "sessao=" + cookie
    dados = bruto if bruto is not None else (None if corpo is None else json.dumps(corpo).encode())
    h = http.client.HTTPConnection("127.0.0.1", PORTA, timeout=20)
    h.request(metodo, caminho, body=dados, headers=cab)
    r = h.getresponse()
    texto = r.read()
    h.close()
    return r.status, (json.loads(texto) if texto else None), dict((k.lower(), v) for k, v in r.getheaders()), r.getheaders()


def criar_conta(nome):
    """Cria uma conta de teste (@exemplo.com) e devolve o cookie da sessão."""
    status, _, _, cabs = pedir("POST", "/api/conta", {"nome": nome, "email": nome.lower() + "@exemplo.com", "senha": SENHA})
    assert status == 201, status
    return [v for k, v in cabs if k.lower() == "set-cookie"][0].split(";")[0].split("=", 1)[1]


class TempoLivre(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Banco temporário só para estes testes.
        cls.pasta = tempfile.TemporaryDirectory()
        cls.caminho_antigo = banco.CAMINHO
        banco.CAMINHO = Path(cls.pasta.name) / "teste.db"
        banco._tabelas_prontas = False
        cls.servidor = uvicorn.Server(uvicorn.Config(main.app, host="127.0.0.1", port=PORTA, log_level="warning"))
        cls.fio = threading.Thread(target=cls.servidor.run, daemon=True)
        cls.fio.start()
        for _ in range(100):
            if cls.servidor.started:
                break
            time.sleep(0.1)
        cls.ana = criar_conta("Ana")
        cls.bia = criar_conta("Bia")

    @classmethod
    def tearDownClass(cls):
        cls.servidor.should_exit = True
        cls.fio.join(10)
        banco.CAMINHO = cls.caminho_antigo
        banco._tabelas_prontas = False
        cls.pasta.cleanup()

    def test_01_sem_login_da_401(self):
        for metodo, corpo in (("GET", None), ("PUT", {"dias": [60] * 7})):
            status, dados, cab, _ = pedir(metodo, "/api/tempo-livre", corpo)
            self.assertEqual(status, 401)
            self.assertEqual(dados["erro"], "sem_sessao")
            self.assertEqual(cab["cache-control"], "no-store")

    def test_02_antes_de_salvar_vem_null(self):
        status, dados, _, _ = pedir("GET", "/api/tempo-livre", cookie=self.ana)
        self.assertEqual((status, dados), (200, {"dias": None}))

    def test_03_salvar_e_ler(self):
        dias = [30, 45, 0, 60, 90, 120, 720]  # 0 e 720 são aceitos
        status, dados, _, _ = pedir("PUT", "/api/tempo-livre", {"dias": dias}, cookie=self.ana)
        self.assertEqual((status, dados), (200, {"dias": dias}))
        status, dados, _, _ = pedir("GET", "/api/tempo-livre", cookie=self.ana)
        self.assertEqual((status, dados), (200, {"dias": dias}))

    def test_04_salvar_de_novo_troca_sem_duplicar(self):
        pedir("PUT", "/api/tempo-livre", {"dias": [1, 2, 3, 4, 5, 6, 7]}, cookie=self.ana)
        status, dados, _, _ = pedir("PUT", "/api/tempo-livre", {"dias": [7, 6, 5, 4, 3, 2, 1]}, cookie=self.ana)
        self.assertEqual(dados, {"dias": [7, 6, 5, 4, 3, 2, 1]})
        self.assertEqual(pedir("GET", "/api/tempo-livre", cookie=self.ana)[1], {"dias": [7, 6, 5, 4, 3, 2, 1]})
        conn = banco.abrir(None)
        linhas = conn.execute("SELECT COUNT(*) FROM tempo_livre").fetchone()[0]
        conn.close()
        self.assertEqual(linhas, 1)  # só a Ana salvou até aqui

    def test_05_fora_do_limite(self):
        for ruim in (-1, 721, 100000, 10**30):
            status, dados, _, _ = pedir("PUT", "/api/tempo-livre", {"dias": [60, 60, 60, ruim, 60, 60, 60]}, cookie=self.ana)
            self.assertEqual(status, 422, ruim)
            self.assertEqual(dados, {"erro": "fora_do_limite", "mensagem": "Use de 0 a 720 minutos por dia."})

    def test_06_dados_invalidos(self):
        casos = {
            "6 valores": {"dias": [60] * 6},
            "8 valores": {"dias": [60] * 8},
            "lista vazia": {"dias": []},
            "texto no item": {"dias": [60, 60, "60", 60, 60, 60, 60]},
            "true": {"dias": [60, 60, True, 60, 60, 60, 60]},
            "false": {"dias": [False] + [60] * 6},
            "30.5": {"dias": [60, 60, 30.5, 60, 60, 60, 60]},
            "60.0": {"dias": [60.0] + [60] * 6},
            "null no item": {"dias": [None] + [60] * 6},
            "lista dentro": {"dias": [[60]] + [60] * 6},
            "dias nao e lista": {"dias": "60,60,60,60,60,60,60"},
            "dias objeto": {"dias": {"seg": 60}},
            "dias null": {"dias": None},
            "sem dias": {},
            "corpo e lista": [60] * 7,
            "texto e fora do limite juntos": {"dias": ["a", 800, 60, 60, 60, 60, 60]},
        }
        for nome, corpo in casos.items():
            status, dados, _, _ = pedir("PUT", "/api/tempo-livre", corpo, cookie=self.ana)
            self.assertEqual((status, dados["erro"]), (422, "dados_invalidos"), nome)

    def test_07_sem_json(self):
        for nome, args in {
            "sem Content-Type": dict(bruto=b'{"dias":[60,60,60,60,60,60,60]}', tipo=None),
            "Content-Type texto": dict(bruto=b'{"dias":[60,60,60,60,60,60,60]}', tipo="text/plain"),
            "JSON quebrado": dict(bruto=b"{dias"),
            "corpo vazio": dict(bruto=b""),
        }.items():
            status, dados, _, _ = pedir("PUT", "/api/tempo-livre", cookie=self.ana, **args)
            self.assertEqual((status, dados["erro"]), (422, "dados_invalidos"), nome)

    def test_08_erro_nao_muda_o_que_estava_salvo(self):
        antes = pedir("GET", "/api/tempo-livre", cookie=self.ana)[1]
        pedir("PUT", "/api/tempo-livre", {"dias": [60] * 6}, cookie=self.ana)
        pedir("PUT", "/api/tempo-livre", {"dias": [999] * 7}, cookie=self.ana)
        self.assertEqual(pedir("GET", "/api/tempo-livre", cookie=self.ana)[1], antes)

    def test_09_duas_contas(self):
        ana = pedir("GET", "/api/tempo-livre", cookie=self.ana)[1]["dias"]
        # A Bia ainda não salvou: não vê o da Ana.
        self.assertEqual(pedir("GET", "/api/tempo-livre", cookie=self.bia)[1], {"dias": None})
        # usuario_id no corpo é ignorado: a Bia só muda o dela.
        pedir("PUT", "/api/tempo-livre", {"dias": [10] * 7, "usuario_id": 1}, cookie=self.bia)
        self.assertEqual(pedir("GET", "/api/tempo-livre", cookie=self.bia)[1], {"dias": [10] * 7})
        self.assertEqual(pedir("GET", "/api/tempo-livre", cookie=self.ana)[1], {"dias": ana})
        pedir("PUT", "/api/tempo-livre", {"dias": [20] * 7}, cookie=self.ana)
        self.assertEqual(pedir("GET", "/api/tempo-livre", cookie=self.bia)[1], {"dias": [10] * 7})

    def test_10_apagar_a_conta_apaga_o_tempo_livre(self):
        conn = banco.abrir(None)
        antes = conn.execute("SELECT COUNT(*) FROM tempo_livre").fetchone()[0]
        conn.execute("DELETE FROM usuarios WHERE email = ?", ("bia@exemplo.com",))
        conn.commit()
        depois = conn.execute("SELECT COUNT(*) FROM tempo_livre").fetchone()[0]
        conn.close()
        self.assertEqual((antes, depois), (2, 1))


if __name__ == "__main__":
    unittest.main()
