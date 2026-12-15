"""Apoio dos testes que precisam da API no ar: sobe a API num banco SQLite temporário e faz pedidos.

Não mexe no studyflow.db. As contas são @exemplo.com e a senha é sorteada na hora.
"""
import http.client
import json
import os
import sys
import tempfile
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Garante SQLite local e sem modo Vercel, não importa o ambiente de quem roda.
for nome in ("DATABASE_URL", "LISTA_DATABASE_URL", "VERCEL"):
    os.environ.pop(nome, None)

import uvicorn  # noqa: E402

import banco  # noqa: E402
import main  # noqa: E402

SENHA = "teste-" + os.urandom(6).hex()  # sorteada: nenhuma senha fica no código
_contas = 0


class Api:
    """A API rodando numa porta, com banco temporário e (opcional) o dia de hoje fixo."""

    def __init__(self, porta, hoje=None):
        self.porta = porta
        self.hoje = hoje

    def iniciar(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.caminho_antigo = banco.CAMINHO
        self.hoje_antigo = os.environ.get("STUDYFLOW_HOJE")
        banco.CAMINHO = Path(self.pasta.name) / "teste.db"
        banco._tabelas_prontas = False
        if self.hoje:
            os.environ["STUDYFLOW_HOJE"] = self.hoje
        self.servidor = uvicorn.Server(uvicorn.Config(main.app, host="127.0.0.1", port=self.porta, log_level="warning"))
        self.fio = threading.Thread(target=self.servidor.run, daemon=True)
        self.fio.start()
        for _ in range(100):
            if self.servidor.started:
                break
            time.sleep(0.1)

    def parar(self):
        self.servidor.should_exit = True
        self.fio.join(10)
        banco.CAMINHO = self.caminho_antigo
        banco._tabelas_prontas = False
        if self.hoje_antigo is None:
            os.environ.pop("STUDYFLOW_HOJE", None)
        else:
            os.environ["STUDYFLOW_HOJE"] = self.hoje_antigo
        self.pasta.cleanup()

    def pedir(self, metodo, caminho, corpo=None, cookie=None, bruto=None, tipo="application/json"):
        """Devolve (status, json ou None, cabeçalhos em minúsculas)."""
        cab = {}
        if tipo:
            cab["Content-Type"] = tipo
        if cookie:
            cab["Cookie"] = "sessao=" + cookie
        dados = bruto if bruto is not None else (None if corpo is None else json.dumps(corpo).encode())
        h = http.client.HTTPConnection("127.0.0.1", self.porta, timeout=20)
        h.request(metodo, caminho, body=dados, headers=cab)
        r = h.getresponse()
        texto = r.read()
        cabecalhos = r.getheaders()
        h.close()
        return r.status, (json.loads(texto) if texto else None), dict((k.lower(), v) for k, v in cabecalhos)

    def nova_conta(self):
        """Cria uma conta nova de teste e devolve o cookie da sessão."""
        global _contas
        _contas += 1
        nome = "Pessoa%d" % _contas
        h = http.client.HTTPConnection("127.0.0.1", self.porta, timeout=20)
        h.request("POST", "/api/conta", headers={"Content-Type": "application/json"},
                  body=json.dumps({"nome": nome, "email": nome.lower() + "@exemplo.com", "senha": SENHA}).encode())
        r = h.getresponse()
        r.read()
        cookie = [v for k, v in r.getheaders() if k.lower() == "set-cookie"][0].split(";")[0].split("=", 1)[1]
        h.close()
        assert r.status == 201, r.status
        return cookie

    def sql(self, comando, params=()):
        """Roda um SQL direto no banco temporário (com chaves estrangeiras ligadas)."""
        conn = banco.abrir(None)
        try:
            cur = conn.execute(comando, params)
            linhas = cur.fetchall() if cur.description else None
            conn.commit()
            return linhas
        finally:
            conn.close()
