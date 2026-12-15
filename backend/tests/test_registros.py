"""Testes dos registros de estudo e do feito_min das metas de tempo.

Rodam no SQLite, num banco temporário, com o dia de hoje fixo em 2026-12-16 (quarta-feira):
a semana é de 2026-12-14 (segunda) a 2026-12-20 (domingo).

Como rodar (dentro de backend/):  .venv/bin/python -m unittest discover -s tests
"""
import unittest

from ajuda import Api

api = Api(8766, hoje="2026-12-16")
HOJE, ONTEM, SEGUNDA, DOMINGO_ANTES, SEIS_ATRAS, SETE_ATRAS, AMANHA = (
    "2026-12-16", "2026-12-15", "2026-12-14", "2026-12-13", "2026-12-10", "2026-12-09", "2026-12-17")


class Registros(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        api.iniciar()

    @classmethod
    def tearDownClass(cls):
        api.parar()

    def setUp(self):
        # Cada teste usa duas contas novas, cada uma com uma matéria.
        self.a, self.b = api.nova_conta(), api.nova_conta()
        self.ma = self.materia(self.a, "Banco de Dados")
        self.mb = self.materia(self.b, "Da Bia")

    # --- atalhos ---
    def materia(self, cookie, nome):
        status, m, _ = api.pedir("POST", "/api/materias", {"nome": nome, "tipo": "curso", "cor": "azul"}, cookie)
        self.assertEqual(status, 201)
        return m["id"]

    def meta(self, cookie, **campos):
        status, m, _ = api.pedir("POST", "/api/metas", campos, cookie)
        self.assertEqual(status, 201, m)
        return m["id"]

    def registrar(self, cookie, materia_id, minutos=30, dia=HOJE, **extra):
        return api.pedir("POST", "/api/registros", {"materia_id": materia_id, "minutos": minutos, "dia": dia, **extra}, cookie)

    def feito(self, cookie, meta_id):
        _, dados, _ = api.pedir("GET", "/api/metas", cookie=cookie)
        return [m for m in dados["metas"] if m["id"] == meta_id][0]

    def contar(self):
        """Quantos registros a conta A tem no banco (as outras contas dos testes não entram)."""
        return api.sql("SELECT COUNT(*) FROM registros WHERE usuario_id = "
                       "(SELECT usuario_id FROM materias WHERE id = ?)", (self.ma,))[0][0]

    # --- testes ---
    def test_01_sem_login_da_401(self):
        for metodo, caminho, corpo in (("GET", "/api/registros", None),
                                       ("POST", "/api/registros", {"materia_id": 1, "minutos": 30, "dia": HOJE}),
                                       ("DELETE", "/api/registros/1", None)):
            status, dados, cab = api.pedir(metodo, caminho, corpo)
            self.assertEqual((status, dados["erro"], cab["cache-control"]), (401, "sem_sessao", "no-store"), caminho)

    def test_02_criar_e_listar(self):
        status, r, _ = self.registrar(self.a, self.ma, 45, HOJE)
        self.assertEqual(status, 201)
        self.assertEqual(r, {"id": r["id"], "materia_id": self.ma, "materia_nome": "Banco de Dados",
                             "materia_cor": "azul", "minutos": 45, "dia": HOJE})
        status, lista, _ = api.pedir("GET", "/api/registros", cookie=self.a)
        self.assertEqual((status, lista), (200, [r]))

    def test_03_limites_de_minutos(self):
        for minutos in (5, 720):
            self.assertEqual(self.registrar(self.a, self.ma, minutos)[0], 201, minutos)
        antes = self.contar()
        for minutos in (4, 721, 0, -1, 10**30):
            status, dados, _ = self.registrar(self.a, self.ma, minutos)
            self.assertEqual((status, dados), (422, {"erro": "tempo_fora", "mensagem": "Use de 5 minutos a 12 horas."}), minutos)
        self.assertEqual(self.contar(), antes)

    def test_04_limites_de_dia(self):
        for dia in (HOJE, SEIS_ATRAS):
            self.assertEqual(self.registrar(self.a, self.ma, 30, dia)[0], 201, dia)
        antes = self.contar()
        for dia in (AMANHA, SETE_ATRAS, "2027-12-16", "2020-01-01"):
            status, dados, _ = self.registrar(self.a, self.ma, 30, dia)
            self.assertEqual((status, dados), (422, {"erro": "dia_invalido", "mensagem": "Escolha hoje ou um dos últimos 6 dias."}), dia)
        self.assertEqual(self.contar(), antes)

    def test_05_dados_invalidos(self):
        ok = {"materia_id": self.ma, "minutos": 30, "dia": HOJE}
        casos = {"sem materia_id": {k: v for k, v in ok.items() if k != "materia_id"},
                 "sem minutos": {k: v for k, v in ok.items() if k != "minutos"},
                 "sem dia": {k: v for k, v in ok.items() if k != "dia"},
                 "materia texto": {**ok, "materia_id": str(self.ma)}, "materia true": {**ok, "materia_id": True},
                 "materia 1.5": {**ok, "materia_id": 1.5}, "materia null": {**ok, "materia_id": None},
                 "minutos texto": {**ok, "minutos": "30"}, "minutos true": {**ok, "minutos": True},
                 "minutos false": {**ok, "minutos": False}, "minutos 30.5": {**ok, "minutos": 30.5},
                 "minutos 30.0": {**ok, "minutos": 30.0}, "minutos null": {**ok, "minutos": None},
                 "dia numero": {**ok, "dia": 20261216}, "dia null": {**ok, "dia": None}, "dia vazio": {**ok, "dia": ""},
                 "dia mes 13": {**ok, "dia": "2026-13-01"}, "dia 30 de fevereiro": {**ok, "dia": "2026-02-30"},
                 "dia sem tracos": {**ok, "dia": "20261216"}, "dia brasileiro": {**ok, "dia": "16/12/2026"},
                 "dia com hora": {**ok, "dia": "2026-12-16T10:00"}, "dia com digitos unicode": {**ok, "dia": "２０２６-12-16"},
                 "concluir texto": {**ok, "concluir_meta_id": "1"}, "concluir true": {**ok, "concluir_meta_id": True},
                 "concluir 1.5": {**ok, "concluir_meta_id": 1.5}, "corpo lista": [1, 2, 3], "corpo vazio": {}}
        for nome, corpo in casos.items():
            status, dados, _ = api.pedir("POST", "/api/registros", corpo, self.a)
            self.assertEqual((status, dados["erro"]), (422, "dados_invalidos"), nome)
        for nome, args in {"sem Content-Type": dict(bruto=b"{}", tipo=None), "text/plain": dict(bruto=b"{}", tipo="text/plain"),
                           "JSON quebrado": dict(bruto=b"{x")}.items():
            status, dados, _ = api.pedir("POST", "/api/registros", cookie=self.a, **args)
            self.assertEqual((status, dados["erro"]), (422, "dados_invalidos"), nome)
        self.assertEqual(self.contar(), 0)
        # concluir_meta_id null conta como ausente
        self.assertEqual(self.registrar(self.a, self.ma, concluir_meta_id=None)[0], 201)

    def test_06_materia_inexistente_ou_de_outra_pessoa(self):
        for materia in (999999, 0, -1, 10**30, self.mb):
            status, dados, _ = self.registrar(self.a, materia)
            self.assertEqual((status, dados["erro"]), (404, "nao_encontrado"), materia)
        self.assertEqual(self.contar(), 0)

    def test_07_listar_so_sete_dias_do_mais_novo_ao_mais_antigo(self):
        ids = {dia: self.registrar(self.a, self.ma, 10, dia)[1]["id"] for dia in (SEIS_ATRAS, HOJE, ONTEM)}
        outro = self.registrar(self.a, self.ma, 20, HOJE)[1]["id"]  # mesmo dia, mais novo
        # registros fora da janela, gravados direto no banco
        for dia in (SETE_ATRAS, AMANHA):
            api.sql("INSERT INTO registros (usuario_id, materia_id, minutos, dia, criado_em) "
                    "SELECT usuario_id, id, 10, ?, 'x' FROM materias WHERE id = ?", (dia, self.ma))
        _, lista, _ = api.pedir("GET", "/api/registros", cookie=self.a)
        self.assertEqual([r["id"] for r in lista], [outro, ids[HOJE], ids[ONTEM], ids[SEIS_ATRAS]])
        self.assertEqual(api.pedir("GET", "/api/registros", cookie=self.b)[1], [])

    def test_08_feito_min_soma_e_apagar_tira(self):
        meta = self.meta(self.a, materia_id=self.ma, tipo="tempo", alvo_min=300)
        outra = self.materia(self.a, "Python")
        self.assertEqual((self.feito(self.a, meta)["feito_min"], self.feito(self.a, meta)["concluida"]), (0, False))
        r1 = self.registrar(self.a, self.ma, 60, HOJE)[1]["id"]
        self.assertEqual(self.feito(self.a, meta)["feito_min"], 60)
        self.registrar(self.a, self.ma, 30, SEGUNDA)          # segunda: dentro da semana
        self.assertEqual(self.feito(self.a, meta)["feito_min"], 90)
        self.registrar(self.a, self.ma, 50, DOMINGO_ANTES)    # domingo anterior: fora da semana
        self.registrar(self.a, outra, 70, HOJE)               # outra matéria: não entra
        self.assertEqual(self.feito(self.a, meta)["feito_min"], 90)
        r2 = self.registrar(self.a, self.ma, 210, ONTEM)[1]["id"]
        m = self.feito(self.a, meta)
        self.assertEqual((m["feito_min"], m["concluida"]), (300, True))
        self.assertEqual(api.pedir("DELETE", "/api/registros/%d" % r2, cookie=self.a)[0], 204)
        m = self.feito(self.a, meta)
        self.assertEqual((m["feito_min"], m["concluida"]), (90, False))
        self.assertEqual(api.pedir("DELETE", "/api/registros/%d" % r1, cookie=self.a)[0], 204)
        self.assertEqual(self.feito(self.a, meta)["feito_min"], 30)
        # a meta de tarefa continua com feito_min null
        tarefa = self.meta(self.a, materia_id=self.ma, tipo="tarefa", descricao="Ler")
        self.assertIsNone(self.feito(self.a, tarefa)["feito_min"])

    def test_09_concluir_meta_marca_a_tarefa_da_mesma_materia(self):
        tarefa = self.meta(self.a, materia_id=self.ma, tipo="tarefa", descricao="Terminar o módulo 3")
        self.assertFalse(self.feito(self.a, tarefa)["concluida"])
        status, r, _ = self.registrar(self.a, self.ma, 30, HOJE, concluir_meta_id=tarefa)
        self.assertEqual(status, 201)
        self.assertTrue(self.feito(self.a, tarefa)["concluida"])
        # de novo na mesma tarefa: tudo bem
        self.assertEqual(self.registrar(self.a, self.ma, 30, HOJE, concluir_meta_id=tarefa)[0], 201)

    def test_10_concluir_meta_invalida_nao_grava_nada(self):
        outra = self.materia(self.a, "Python")
        tarefa_outra_materia = self.meta(self.a, materia_id=outra, tipo="tarefa", descricao="Ler")
        meta_tempo = self.meta(self.a, materia_id=self.ma, tipo="tempo", alvo_min=60)
        for nome, meta_id in (("tarefa de outra matéria", tarefa_outra_materia), ("meta de tempo", meta_tempo)):
            status, dados, _ = self.registrar(self.a, self.ma, 30, HOJE, concluir_meta_id=meta_id)
            self.assertEqual((status, dados["erro"]), (422, "dados_invalidos"), nome)
        self.assertEqual(self.contar(), 0)
        self.assertFalse(self.feito(self.a, tarefa_outra_materia)["concluida"])
        # erro de minutos ou de dia também não marca a tarefa
        tarefa = self.meta(self.a, materia_id=self.ma, tipo="tarefa", descricao="Outra")
        self.registrar(self.a, self.ma, 4, HOJE, concluir_meta_id=tarefa)
        self.registrar(self.a, self.ma, 30, AMANHA, concluir_meta_id=tarefa)
        self.assertFalse(self.feito(self.a, tarefa)["concluida"])
        self.assertEqual(self.contar(), 0)
        # meta que não existe ou é de outra semana: 404, nada gravado
        for meta_id in (999999, 0, -1, 10**30):
            self.assertEqual(self.registrar(self.a, self.ma, 30, HOJE, concluir_meta_id=meta_id)[0], 404, meta_id)
        api.sql("UPDATE metas SET semana = '2026-12-07' WHERE id = ?", (tarefa,))
        self.assertEqual(self.registrar(self.a, self.ma, 30, HOJE, concluir_meta_id=tarefa)[0], 404)
        self.assertEqual(api.sql("SELECT concluida FROM metas WHERE id = ?", (tarefa,))[0][0], 0)
        self.assertEqual(self.contar(), 0)

    def test_11_apagar_registro(self):
        tarefa = self.meta(self.a, materia_id=self.ma, tipo="tarefa", descricao="Ler")
        r = self.registrar(self.a, self.ma, 30, HOJE, concluir_meta_id=tarefa)[1]["id"]
        status, dados, cab = api.pedir("DELETE", "/api/registros/%d" % r, cookie=self.a)
        self.assertEqual((status, dados, cab["cache-control"]), (204, None, "no-store"))
        self.assertTrue(self.feito(self.a, tarefa)["concluida"])  # apagar não desmarca
        self.assertEqual(api.pedir("DELETE", "/api/registros/%d" % r, cookie=self.a)[0], 404)
        for ruim in ("abc", "0", "-1", "1.5", "99999", "9" * 30, "%EF%BC%91"):
            status, dados, _ = api.pedir("DELETE", "/api/registros/" + ruim, cookie=self.a)
            self.assertEqual((status, dados["erro"]), (404, "nao_encontrado"), ruim)

    def test_12_duas_contas(self):
        tarefa_a = self.meta(self.a, materia_id=self.ma, tipo="tarefa", descricao="Ler")
        r_a = self.registrar(self.a, self.ma, 30, HOJE)[1]["id"]
        antes = api.sql("SELECT * FROM registros ORDER BY id"), api.sql("SELECT id, concluida FROM metas ORDER BY id")
        # B não registra em matéria de A
        self.assertEqual(self.registrar(self.b, self.ma)[0], 404)
        # B não conclui tarefa de A (nem usando a própria matéria)
        self.assertEqual(self.registrar(self.b, self.mb, 30, HOJE, concluir_meta_id=tarefa_a)[0], 404)
        self.assertEqual(self.registrar(self.b, self.ma, 30, HOJE, concluir_meta_id=tarefa_a)[0], 404)
        # B não lista nem apaga o registro de A
        self.assertEqual(api.pedir("GET", "/api/registros", cookie=self.b)[1], [])
        status, dados, _ = api.pedir("DELETE", "/api/registros/%d" % r_a, cookie=self.b)
        self.assertEqual((status, dados["erro"]), (404, "nao_encontrado"))
        # usuario_id no corpo é ignorado
        status, r, _ = self.registrar(self.b, self.mb, 30, HOJE, usuario_id=1)
        self.assertEqual(status, 201)
        self.assertEqual(api.pedir("GET", "/api/registros", cookie=self.a)[1][0]["id"], r_a)
        # nada mudou para a A
        depois = api.sql("SELECT * FROM registros ORDER BY id"), api.sql("SELECT id, concluida FROM metas ORDER BY id")
        self.assertEqual(depois[0][:len(antes[0])], antes[0])
        self.assertEqual(len(depois[0]), len(antes[0]) + 1)  # só o registro da própria B
        self.assertEqual(depois[1], antes[1])

    def test_13_apagar_materia_apaga_registros_mas_apagar_meta_nao(self):
        meta = self.meta(self.a, materia_id=self.ma, tipo="tempo", alvo_min=60)
        self.registrar(self.a, self.ma, 30, HOJE)
        self.assertEqual(api.pedir("DELETE", "/api/metas/%d" % meta, cookie=self.a)[0], 204)
        self.assertEqual(len(api.pedir("GET", "/api/registros", cookie=self.a)[1]), 1)  # meta apagada: registro fica
        self.assertEqual(api.pedir("DELETE", "/api/materias/%d" % self.ma, cookie=self.a)[0], 204)
        self.assertEqual(api.pedir("GET", "/api/registros", cookie=self.a)[1], [])
        self.assertEqual(api.sql("SELECT COUNT(*) FROM registros WHERE materia_id = ?", (self.ma,))[0][0], 0)

    def test_14_apagar_a_conta_apaga_os_registros(self):
        self.registrar(self.a, self.ma, 30, HOJE)
        self.registrar(self.b, self.mb, 30, HOJE)
        dono = api.sql("SELECT usuario_id FROM materias WHERE id = ?", (self.ma,))[0][0]
        api.sql("DELETE FROM usuarios WHERE id = ?", (dono,))
        self.assertEqual(api.sql("SELECT COUNT(*) FROM registros WHERE usuario_id = ?", (dono,))[0][0], 0)
        self.assertEqual(len(api.pedir("GET", "/api/registros", cookie=self.b)[1]), 1)


if __name__ == "__main__":
    unittest.main()
