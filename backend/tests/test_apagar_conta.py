"""Testes de POST /api/conta/apagar (apagar a conta).

Rodam no SQLite, num banco temporário.
Como rodar (dentro de backend/):  .venv/bin/python -m unittest discover -s tests
"""
import unittest

import banco
from ajuda import SENHA, Api

api = Api(8767, hoje="2026-12-16")
TABELAS_DA_CONTA = ("sessoes_usuario", "materias", "metas", "tempo_livre", "registros")


class ApagarConta(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api.iniciar()
        api.sql(banco.TABELA)  # a tabela da lista de espera

    @classmethod
    def tearDownClass(cls):
        api.parar()

    def conta_com_dados(self):
        """Cria uma conta com matéria, metas, tempo livre e registro. Devolve (cookie, id, email)."""
        cookie = api.nova_conta()
        _, eu, _ = api.pedir("GET", "/api/conta", cookie=cookie)
        uid = api.sql("SELECT id FROM usuarios WHERE email = ?", (eu["email"],))[0][0]
        _, m, _ = api.pedir("POST", "/api/materias", {"nome": "Redes", "tipo": "curso", "cor": "azul"}, cookie)
        api.pedir("POST", "/api/metas", {"materia_id": m["id"], "tipo": "tempo", "alvo_min": 60}, cookie)
        api.pedir("POST", "/api/metas", {"materia_id": m["id"], "tipo": "tarefa", "descricao": "Ler"}, cookie)
        api.pedir("PUT", "/api/tempo-livre", {"dias": [60, 0, 0, 0, 0, 0, 0]}, cookie)
        s, _, _ = api.pedir("POST", "/api/registros", {"materia_id": m["id"], "minutos": 30, "dia": "2026-12-16"}, cookie)
        self.assertEqual(s, 201)
        return cookie, uid, eu["email"]

    def linhas(self, uid):
        """Quantas linhas da conta existem em cada tabela (usuarios incluída)."""
        n = {"usuarios": api.sql("SELECT COUNT(*) FROM usuarios WHERE id = ?", (uid,))[0][0]}
        for t in TABELAS_DA_CONTA:
            n[t] = api.sql("SELECT COUNT(*) FROM %s WHERE usuario_id = ?" % t, (uid,))[0][0]
        return n

    def test_01_sem_login(self):
        s, corpo, _ = api.pedir("POST", "/api/conta/apagar", {"senha": SENHA})
        self.assertEqual((s, corpo["erro"]), (401, "sem_sessao"))

    def test_02_corpo_invalido(self):
        cookie, uid, _ = self.conta_com_dados()
        for kw in ({"bruto": b"{quebrado"}, {"corpo": {}}, {"corpo": {"senha": 123}},
                   {"corpo": {"senha": None}}, {"corpo": [SENHA]}, {"corpo": {"senha": SENHA}, "tipo": "text/plain"}):
            s, corpo, _ = api.pedir("POST", "/api/conta/apagar", cookie=cookie, **kw)
            self.assertEqual((s, corpo["erro"]), (422, "dados_invalidos"), kw)
        self.assertEqual(self.linhas(uid)["usuarios"], 1)

    def test_03_senha_certa_apaga_tudo(self):
        cookie, uid, email = self.conta_com_dados()
        antes = self.linhas(uid)
        self.assertTrue(all(v >= 1 for v in antes.values()), antes)
        s, corpo, cab = api.pedir("POST", "/api/conta/apagar", {"senha": SENHA}, cookie)
        self.assertEqual((s, corpo), (204, None))
        self.assertIn("sessao=", cab["set-cookie"])  # cookie apagado
        self.assertIn("max-age=0", cab["set-cookie"].lower())
        self.assertEqual(self.linhas(uid), {k: 0 for k in antes})
        self.assertEqual(api.sql("SELECT COUNT(*) FROM usuarios WHERE email = ?", (email,))[0][0], 0)
        # o cookie antigo não vale mais
        s, corpo, _ = api.pedir("GET", "/api/conta", cookie=cookie)
        self.assertEqual((s, corpo["erro"]), (401, "sem_sessao"))

    def test_04_senha_errada_e_limite(self):
        cookie, uid, _ = self.conta_com_dados()
        for _ in range(5):
            s, corpo, _ = api.pedir("POST", "/api/conta/apagar", {"senha": "errada-" + SENHA}, cookie)
            self.assertEqual((s, corpo["erro"]), (403, "senha_incorreta"))
            self.assertNotIn(SENHA, str(corpo))
        # 6ª tentativa, mesmo com a senha certa: bloqueada e a conta fica
        s, corpo, _ = api.pedir("POST", "/api/conta/apagar", {"senha": SENHA}, cookie)
        self.assertEqual((s, corpo["erro"]), (429, "muitas_tentativas"))
        self.assertEqual(self.linhas(uid)["usuarios"], 1)

    def test_05_erros_antes_da_senha_certa(self):
        cookie, uid, _ = self.conta_com_dados()
        for _ in range(4):
            api.pedir("POST", "/api/conta/apagar", {"senha": "errada-" + SENHA}, cookie)
        s, _, _ = api.pedir("POST", "/api/conta/apagar", {"senha": SENHA}, cookie)
        self.assertEqual(s, 204)
        self.assertEqual(self.linhas(uid)["usuarios"], 0)

    def test_06_inscritos_e_conta_b_ficam(self):
        ca, ua, email_a = self.conta_com_dados()
        cb, ub, _ = self.conta_com_dados()
        antes_b = self.linhas(ub)
        api.sql("INSERT INTO inscritos (email, criado_em) VALUES (?, ?)", (email_a, "2026-12-01T10:00:00+00:00"))
        s, _, _ = api.pedir("POST", "/api/conta/apagar", {"senha": SENHA}, ca)
        self.assertEqual(s, 204)
        self.assertEqual(api.sql("SELECT COUNT(*) FROM inscritos WHERE email = ?", (email_a,))[0][0], 1)
        self.assertEqual(self.linhas(ub), antes_b)
        s, _, _ = api.pedir("GET", "/api/conta", cookie=cb)
        self.assertEqual(s, 200)

    def test_07_limite_usa_o_email_da_sessao(self):
        # Erros da conta A não bloqueiam a conta B.
        ca, _, _ = self.conta_com_dados()
        cb, ub, _ = self.conta_com_dados()
        for _ in range(5):
            api.pedir("POST", "/api/conta/apagar", {"senha": "errada-" + SENHA}, ca)
        s, _, _ = api.pedir("POST", "/api/conta/apagar", {"senha": SENHA}, cb)
        self.assertEqual(s, 204)


if __name__ == "__main__":
    unittest.main()
