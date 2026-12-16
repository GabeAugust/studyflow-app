"""Testes de GET /api/hoje (plano 6.10): os 12 exemplos da 6.11 e os 7 estados.

Rodam no SQLite, num banco temporário, com o dia de hoje fixo em 2026-12-16 (quarta-feira).
Como rodar (dentro de backend/):  .venv/bin/python -m unittest discover -s tests
"""
import unittest

import plano
from ajuda import Api

api = Api(8769, hoje="2026-12-16")
ANTES = "2026-12-14"   # segunda, antes de hoje
HOJE = "2026-12-16"
TL1 = [60, 60, 60, 60, 60, 120, 0]   # LT 420, LA 180 (exemplos 1 e 2)
TL120 = [120] * 7                    # LT 840, LA 360
TL180 = [180] * 7                    # LT 1260, LA 540


class PlanoDeHoje(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api.iniciar()

    @classmethod
    def tearDownClass(cls):
        api.parar()

    # --- atalhos ---
    def materia(self, cookie, nome):
        s, m, _ = api.pedir("POST", "/api/materias", {"nome": nome, "tipo": "curso", "cor": "azul"}, cookie)
        self.assertEqual(s, 201)
        return m["id"]

    def meta_tempo(self, cookie, materia, alvo):
        s, m, _ = api.pedir("POST", "/api/metas", {"materia_id": materia, "tipo": "tempo", "alvo_min": alvo}, cookie)
        self.assertEqual(s, 201, m)
        return m["id"]

    def meta_tarefa(self, cookie, materia, texto="Ler o capítulo"):
        s, m, _ = api.pedir("POST", "/api/metas", {"materia_id": materia, "tipo": "tarefa", "descricao": texto}, cookie)
        self.assertEqual(s, 201, m)
        return m["id"]

    def tempo_livre(self, cookie, dias):
        s, _, _ = api.pedir("PUT", "/api/tempo-livre", {"dias": dias}, cookie)
        self.assertEqual(s, 200)

    def registrar(self, materia, dia, minutos):
        """Direto no banco, para valer qualquer dia da semana."""
        uid = api.sql("SELECT usuario_id FROM materias WHERE id = ?", (materia,))[0][0]
        api.sql("INSERT INTO registros (usuario_id, materia_id, minutos, dia, criado_em) VALUES (?, ?, ?, ?, ?)",
                (uid, materia, minutos, dia, "2026-12-16T12:00:00+00:00"))

    def hoje(self, cookie):
        s, corpo, cab = api.pedir("GET", "/api/hoje", cookie=cookie)
        self.assertEqual((s, cab["cache-control"]), (200, "no-store"))
        return corpo

    def minutos(self, plano_hoje):
        return [(b["materia_nome"], b["minutos"]) for b in plano_hoje["blocos"]]

    def cenario_1(self):
        """Exemplo 1: BD tempo 300 (feito 60), Redes tempo 120 (feito 60), Algoritmos tarefa aberta."""
        c = api.nova_conta()
        self.tempo_livre(c, TL1)
        bd, redes, alg = (self.materia(c, n) for n in ("Banco de Dados", "Redes", "Algoritmos"))
        self.meta_tempo(c, bd, 300)
        self.meta_tempo(c, redes, 120)
        self.meta_tarefa(c, alg, "Terminar o módulo 3")
        self.registrar(bd, ANTES, 60)
        self.registrar(redes, ANTES, 60)
        return c, bd

    def tres_metas(self, tl):
        """Exemplos 3 e 4: A tempo 180 (feito 0), B tempo 120 (feito 0), C tempo 60 (feito 50)."""
        c = api.nova_conta()
        self.tempo_livre(c, tl)
        a, b, cc = (self.materia(c, n) for n in ("A", "B", "C"))
        self.meta_tempo(c, a, 180)
        self.meta_tempo(c, b, 120)
        self.meta_tempo(c, cc, 60)
        self.registrar(cc, ANTES, 50)
        return c

    # --- os 12 exemplos ---
    def test_01_exemplo_1(self):
        c, _ = self.cenario_1()
        r = self.hoje(c)
        self.assertEqual((r["estado"], r["livre_dia"], r["livre_hoje"]), ("plano", 60, 60))
        self.assertEqual(self.minutos(r), [("Banco de Dados", 60)])
        self.assertEqual([t["materia_nome"] for t in r["tarefas"]], ["Algoritmos"])
        self.assertEqual(set(r), {"nome", "hoje", "estado", "livre_dia", "livre_hoje", "blocos", "tarefas", "sequencia", "semana_min"})
        self.assertEqual(set(r["blocos"][0]), {"meta_id", "materia_id", "materia_nome", "materia_cor", "minutos"})
        self.assertEqual(set(r["tarefas"][0]), {"meta_id", "materia_id", "descricao", "materia_nome", "materia_cor"})
        self.assertEqual(r["hoje"], HOJE)

    def test_02_exemplo_2(self):
        c, bd = self.cenario_1()
        self.registrar(bd, HOJE, 20)
        r = self.hoje(c)
        self.assertEqual((r["livre_hoje"], self.minutos(r)), (40, [("Banco de Dados", 40)]))

    def test_03_exemplo_3(self):
        r = self.hoje(self.tres_metas(TL120))
        self.assertEqual(self.minutos(r), [("A", 75), ("B", 45)])

    def test_04_exemplo_4(self):
        r = self.hoje(self.tres_metas(TL180))
        self.assertEqual(self.minutos(r), [("A", 130), ("B", 50)])

    def test_05_exemplo_5_folga(self):
        c = api.nova_conta()
        self.tempo_livre(c, [60, 60, 0, 60, 60, 60, 60])
        self.meta_tempo(c, self.materia(c, "BD"), 120)
        self.assertEqual(self.hoje(c)["estado"], "folga")

    def test_06_exemplo_6_tempo_usado(self):
        c = api.nova_conta()
        self.tempo_livre(c, [60, 60, 60, 60, 60, 60, 60])
        bd = self.materia(c, "BD")
        self.meta_tempo(c, bd, 300)
        self.registrar(bd, HOJE, 60)
        r = self.hoje(c)
        self.assertEqual((r["estado"], r["livre_hoje"], r["blocos"]), ("tempo_usado", 0, []))

    def test_07_exemplo_7_todas_cumpridas(self):
        c = api.nova_conta()
        self.tempo_livre(c, TL120)
        bd = self.materia(c, "BD")
        self.meta_tempo(c, bd, 60)
        tarefa = self.meta_tarefa(c, bd)
        self.registrar(bd, ANTES, 60)
        self.assertEqual(self.hoje(c)["estado"], "plano")  # a tarefa ainda está aberta
        s, _, _ = api.pedir("PATCH", "/api/metas/%d/concluida" % tarefa, {"concluida": True}, c)
        self.assertEqual(s, 200)
        r = self.hoje(c)
        self.assertEqual((r["estado"], r["blocos"], r["tarefas"]), ("todas_cumpridas", [], []))

    def test_08_exemplo_8_sem_materias(self):
        c = api.nova_conta()
        self.tempo_livre(c, TL120)
        r = self.hoje(c)
        self.assertEqual((r["estado"], r["livre_dia"], r["blocos"], r["tarefas"], r["sequencia"]),
                         ("sem_materias", 120, [], [], 0))

    def test_09_exemplo_9_sem_metas(self):
        c = api.nova_conta()
        self.tempo_livre(c, TL120)
        self.materia(c, "BD")
        self.assertEqual(self.hoje(c)["estado"], "sem_metas")

    def test_10_exemplo_10_sem_tempo_livre(self):
        c = api.nova_conta()
        self.meta_tempo(c, self.materia(c, "BD"), 120)
        r = self.hoje(c)
        self.assertEqual((r["estado"], r["livre_dia"], r["livre_hoje"]), ("sem_tempo_livre", None, None))

    def test_11_exemplo_11_so_tarefa(self):
        c = api.nova_conta()
        self.tempo_livre(c, [60, 60, 60, 60, 60, 60, 60])
        self.meta_tarefa(c, self.materia(c, "BD"))
        r = self.hoje(c)
        self.assertEqual((r["estado"], r["blocos"], len(r["tarefas"])), ("plano", [], 1))

    def test_12_exemplo_12(self):
        c = api.nova_conta()
        self.tempo_livre(c, TL120)
        a, x = self.materia(c, "A"), self.materia(c, "X")
        self.meta_tempo(c, a, 60)
        self.meta_tempo(c, x, 70)
        self.registrar(x, ANTES, 60)
        self.assertEqual(self.minutos(self.hoje(c)), [("A", 60)])

    # --- estados, sessão, duas contas ---
    def test_13_sem_tempo_livre_antes_de_sem_materias(self):
        c = api.nova_conta()
        r = self.hoje(c)
        self.assertEqual((r["estado"], r["livre_dia"], r["livre_hoje"]), ("sem_materias", None, None))
        self.materia(c, "BD")
        self.assertEqual(self.hoje(c)["estado"], "sem_metas")

    def test_14_registrar_muda_o_plano(self):
        c, bd = self.cenario_1()
        antes = self.hoje(c)
        s, _, _ = api.pedir("POST", "/api/registros", {"materia_id": bd, "minutos": 30, "dia": HOJE}, c)
        self.assertEqual(s, 201)
        depois = self.hoje(c)
        self.assertEqual((antes["livre_hoje"], depois["livre_hoje"]), (60, 30))
        self.assertEqual(self.minutos(depois), [("Banco de Dados", 30)])
        # apagar o registro volta atrás
        _, regs, _ = api.pedir("GET", "/api/registros", cookie=c)
        api.pedir("DELETE", "/api/registros/%d" % regs[0]["id"], cookie=c)
        self.assertEqual(self.hoje(c)["livre_hoje"], 60)

    def test_15_sequencia_no_plano(self):
        c, bd = self.cenario_1()
        self.assertEqual(self.hoje(c)["sequencia"], 0)  # só segunda tem registro; terça não é folga
        self.registrar(bd, "2026-12-15", 30)
        self.assertEqual(self.hoje(c)["sequencia"], 2)  # segunda e terça

    def test_16_sem_login(self):
        s, corpo, cab = api.pedir("GET", "/api/hoje")
        self.assertEqual((s, corpo["erro"], cab["cache-control"]), (401, "sem_sessao", "no-store"))

    def test_17_duas_contas(self):
        a, _ = self.cenario_1()
        b = api.nova_conta()
        r = self.hoje(b)
        self.assertEqual((r["estado"], r["livre_dia"], r["blocos"], r["tarefas"], r["sequencia"]),
                         ("sem_materias", None, [], [], 0))

    # --- semana_min (tarefa 29). Sem o estado tempo_usado, que só existe com registro hoje. ---
    def test_19_semana_min_zero_sem_registros(self):
        c = api.nova_conta()
        vistos = []

        def conferir():
            r = self.hoje(c)
            self.assertEqual(r["semana_min"], 0)
            vistos.append(r["estado"])

        conferir()
        bd = self.materia(c, "BD")
        conferir()
        tarefa = self.meta_tarefa(c, bd)
        conferir()
        self.tempo_livre(c, TL120)
        conferir()
        self.tempo_livre(c, [0] * 7)
        conferir()
        s, _, _ = api.pedir("PATCH", "/api/metas/%d/concluida" % tarefa, {"concluida": True}, c)
        self.assertEqual(s, 200)
        conferir()
        self.assertEqual(vistos, ["sem_materias", "sem_metas", "sem_tempo_livre", "plano", "folga", "todas_cumpridas"])

    def test_20_semana_min_soma_so_a_semana_e_o_dono(self):
        a, b = api.nova_conta(), api.nova_conta()
        bd, redes = self.materia(a, "BD"), self.materia(b, "Redes")
        self.registrar(bd, HOJE, 25)
        self.registrar(bd, ANTES, 70)          # segunda desta semana
        self.registrar(bd, "2026-12-13", 40)   # domingo passado: não soma
        self.registrar(redes, HOJE, 300)       # outra conta
        self.assertEqual(self.hoje(a)["semana_min"], 95)
        self.assertEqual(self.hoje(b)["semana_min"], 300)

    def test_18_funcao_pura(self):
        meta = {"id": 1, "materia_id": 1, "materia_nome": "A", "materia_cor": "azul", "alvo_min": 60, "feito_min": 0}
        self.assertEqual(plano.montar_blocos([meta], [60] * 7, 2, 0)[0]["minutos"], 60)
        self.assertEqual(plano.montar_blocos([meta], [0] * 7, 2, 0), [])  # guarda: LT = 0
        self.assertEqual(plano.montar_blocos([], [60] * 7, 2, 0), [])


if __name__ == "__main__":
    unittest.main()
