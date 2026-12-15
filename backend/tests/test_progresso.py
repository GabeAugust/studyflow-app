"""Testes de GET /api/progresso e da sequência (plano 6.9 e 6.11).

Rodam no SQLite, num banco temporário, com o dia de hoje fixo em 2026-12-16 (quarta-feira).
Como rodar (dentro de backend/):  .venv/bin/python -m unittest discover -s tests
"""
import unittest
from datetime import date, timedelta

from ajuda import Api

api = Api(8768, hoje="2026-12-16")
HOJE = date(2026, 12, 16)
TODOS_60 = [60] * 7


class Progresso(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api.iniciar()

    @classmethod
    def tearDownClass(cls):
        api.parar()

    def setUp(self):
        self.a, self.b = api.nova_conta(), api.nova_conta()

    # --- atalhos ---
    def materia(self, cookie):
        _, m, _ = api.pedir("POST", "/api/materias", {"nome": "Redes", "tipo": "curso", "cor": "azul"}, cookie)
        return m["id"]

    def tempo_livre(self, cookie, dias):
        s, _, _ = api.pedir("PUT", "/api/tempo-livre", {"dias": dias}, cookie)
        self.assertEqual(s, 200)

    def registrar(self, cookie, materia, dia):
        """Registra 30 minutos num dia (direto no banco, para valer qualquer data, também as antigas)."""
        uid = api.sql("SELECT usuario_id FROM materias WHERE id = ?", (materia,))[0][0]
        api.sql("INSERT INTO registros (usuario_id, materia_id, minutos, dia, criado_em) VALUES (?, ?, 30, ?, ?)",
                (uid, materia, dia, "2026-12-16T12:00:00+00:00"))

    def sequencia(self, cookie):
        s, corpo, _ = api.pedir("GET", "/api/progresso", cookie=cookie)
        self.assertEqual(s, 200)
        return corpo["sequencia"]

    def caso(self, dias, tempo_livre=TODOS_60):
        """Conta nova, registros nos dias dados (números de dezembro), devolve a sequência."""
        c = api.nova_conta()
        m = self.materia(c)
        if tempo_livre is not None:
            self.tempo_livre(c, tempo_livre)
        for d in dias:
            self.registrar(c, m, "2026-12-%02d" % d)
        return self.sequencia(c)

    # --- os 6 exemplos da seção 6.11 ---
    def test_01_exemplo_1(self):
        self.assertEqual(self.caso([16, 15, 14]), 3)

    def test_02_exemplo_2(self):
        self.assertEqual(self.caso([15, 14]), 2)

    def test_03_exemplo_3_folga_nao_quebra(self):
        # terça (15/12) tem 0 minutos
        self.assertEqual(self.caso([16, 14], [60, 0, 60, 60, 60, 60, 60]), 2)

    def test_04_exemplo_4_nada(self):
        self.assertEqual(self.caso([]), 0)
        self.assertEqual(self.caso([10, 11]), 0)  # tem registro, mas faltou ontem e anteontem

    def test_05_exemplo_5_hoje_folga_comeca_ontem(self):
        # quarta (hoje) tem 0 minutos e nenhum registro hoje
        self.assertEqual(self.caso([15, 14], [60, 60, 0, 60, 60, 60, 60]), 2)

    def test_06_exemplo_6_sem_tempo_livre(self):
        self.assertEqual(self.caso([16, 14], None), 1)

    # --- outros casos pedidos ---
    def test_07_so_ontem(self):
        self.assertEqual(self.caso([15]), 1)

    def test_08_mais_de_7_dias(self):
        # de 02/12 a 16/12: 15 dias seguidos, bem mais que os 7 dias de GET /api/registros
        self.assertEqual(self.caso(range(2, 17)), 15)
        self.assertEqual(self.caso(range(1, 16)), 15)  # sem hoje: conta até ontem

    def test_09_folga_no_comeco_e_no_fim(self):
        # só um registro em 14/12 (segunda); ontem (terça) não tem registro e não é folga: 0
        self.assertEqual(self.caso([14], [60, 60, 0, 60, 60, 60, 60]), 0)
        # se terça também é folga, anda até segunda e conta 1
        self.assertEqual(self.caso([14], [60, 0, 0, 60, 60, 60, 60]), 1)
        # folga antes do registro mais antigo não soma
        self.assertEqual(self.caso([15, 14], [0, 0, 0, 60, 60, 60, 60]), 2)

    def test_10_so_registro_de_hoje_e_futuro_ignorado(self):
        self.assertEqual(self.caso([16]), 1)
        self.assertEqual(self.caso([17, 18]), 0)  # dias depois de hoje não contam

    def test_11_sem_login(self):
        s, corpo, cab = api.pedir("GET", "/api/progresso")
        self.assertEqual((s, corpo["erro"], cab["cache-control"]), (401, "sem_sessao", "no-store"))

    def test_12_metas_e_registros_iguais_as_outras_rotas(self):
        m = self.materia(self.a)
        api.pedir("POST", "/api/metas", {"materia_id": m, "tipo": "tempo", "alvo_min": 60}, self.a)
        api.pedir("POST", "/api/metas", {"materia_id": m, "tipo": "tarefa", "descricao": "Ler"}, self.a)
        for dia in ("2026-12-16", "2026-12-15"):
            s, _, _ = api.pedir("POST", "/api/registros", {"materia_id": m, "minutos": 30, "dia": dia}, self.a)
            self.assertEqual(s, 201)
        _, prog, _ = api.pedir("GET", "/api/progresso", cookie=self.a)
        _, metas, _ = api.pedir("GET", "/api/metas", cookie=self.a)
        _, regs, _ = api.pedir("GET", "/api/registros", cookie=self.a)
        self.assertEqual(prog["metas"], metas["metas"])
        self.assertEqual(prog["registros"], regs)
        self.assertEqual((len(prog["metas"]), len(prog["registros"]), prog["metas"][0]["feito_min"]), (2, 2, 60))
        self.assertEqual(set(prog), {"metas", "sequencia", "registros"})

    def test_13_duas_contas(self):
        m = self.materia(self.a)
        api.pedir("POST", "/api/metas", {"materia_id": m, "tipo": "tempo", "alvo_min": 60}, self.a)
        self.tempo_livre(self.a, TODOS_60)
        for d in (16, 15, 14):
            self.registrar(self.a, m, "2026-12-%02d" % d)
        self.assertEqual(self.sequencia(self.a), 3)
        _, prog, _ = api.pedir("GET", "/api/progresso", cookie=self.b)
        self.assertEqual(prog, {"metas": [], "sequencia": 0, "registros": []})

    def test_14_funcao_pura(self):
        import plano
        dias = {HOJE - timedelta(days=i) for i in range(30)}
        self.assertEqual(plano.contar_sequencia(dias, None, HOJE), 30)
        self.assertEqual(plano.contar_sequencia(set(), None, HOJE), 0)


if __name__ == "__main__":
    unittest.main()
