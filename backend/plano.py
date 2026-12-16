"""Progresso e sequência de estudo (plano 6.9). A tarefa 21 (plano de hoje) usa as mesmas funções."""
from datetime import date, timedelta

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

import banco
import conta
import metas
import registros

router = APIRouter()


def contar_sequencia(dias, tempo_livre, hoje):
    """Quantos dias seguidos a pessoa estudou.

    dias: conjunto de datas (date) com registro. tempo_livre: lista de 7 minutos (seg a dom) ou None.
    hoje: date. Não mexe no banco: só anda pelos dias na memória.
    """
    dias = {d for d in dias if d <= hoje}
    if not dias:
        return 0
    mais_antigo = min(dias)
    # Começa hoje se hoje tem registro; senão começa ontem.
    dia = hoje if hoje in dias else hoje - timedelta(days=1)
    total = 0
    while dia >= mais_antigo:
        if dia in dias:
            total += 1
        elif not (tempo_livre is not None and tempo_livre[dia.weekday()] == 0):
            break  # dia sem registro que não é folga: a sequência acaba
        # (dia de folga sem registro: não soma e não quebra)
        dia -= timedelta(days=1)
    return total


def calcular_sequencia(usuario_id, hoje):
    """Busca os dias com registro e o tempo livre da pessoa e devolve a sequência (número)."""
    textos = banco.dias_com_registro(usuario_id, hoje.isoformat())
    dias = {date.fromisoformat(t) for t in textos}
    tempo_livre = banco.ler_tempo_livre(usuario_id)
    return contar_sequencia(dias, tempo_livre, hoje)


# --- Plano de hoje (plano 6.10) ---

def arredondar_5(x):
    """Arredonda para baixo a múltiplo de 5 (só minutos inteiros, sem float)."""
    return (x // 5) * 5


def montar_blocos(metas_tempo, livre, i, estudado_hoje):
    """Divide o tempo livre de hoje entre as metas de tempo mais atrasadas.

    metas_tempo: metas de tempo da semana (dicts da API, da mais antiga para a mais nova).
    livre: os 7 tempos livres (seg a dom). i: dia da semana de hoje (seg = 0).
    estudado_hoje: minutos já registrados hoje. Devolve a lista de blocos (dicts), em ordem.
    """
    lt = sum(livre)             # tempo livre da semana
    la = sum(livre[:i + 1])     # tempo livre até o fim de hoje
    if lt <= 0:                 # guarda: nunca divide por zero
        return []
    sobra = max(0, livre[i] - estudado_hoje)

    # Só metas ainda não cumpridas, com a falta e o atraso de cada uma.
    abertas = []
    for m in metas_tempo:
        feito, alvo = m["feito_min"], m["alvo_min"]
        if feito >= alvo:
            continue
        esperado = (alvo * la + lt - 1) // lt   # quanto já deveria estar feito (para cima)
        abertas.append({"meta": m, "falta": alvo - feito, "atraso": esperado - feito, "bloco": 0})
    # Maior atraso primeiro; depois maior falta; depois a meta mais antiga.
    abertas.sort(key=lambda a: (-a["atraso"], -a["falta"], a["meta"]["id"]))

    # Passo 1: metas atrasadas recebem o que falta para estar em dia.
    for a in abertas:
        if a["atraso"] > 0:
            b = arredondar_5(min(a["atraso"], a["falta"], sobra))
            if b >= 15:
                a["bloco"] = b
                sobra -= b
    # Passo 2: o que sobrou vai para as metas, na mesma ordem.
    if sobra >= 15:
        for a in abertas:
            extra = arredondar_5(min(a["falta"] - a["bloco"], sobra))
            if extra > 0 and a["bloco"] + extra >= 15:
                a["bloco"] += extra
                sobra -= extra

    return [{"meta_id": a["meta"]["id"], "materia_id": a["meta"]["materia_id"],
             "materia_nome": a["meta"]["materia_nome"], "materia_cor": a["meta"]["materia_cor"],
             "minutos": a["bloco"]} for a in abertas if a["bloco"] > 0]


def escolher_estado(tem_materias, metas, livre, i, livre_hoje, estudado_hoje):
    """O primeiro estado da tabela da 6.10 que valer."""
    if not tem_materias:
        return "sem_materias"
    if not metas:
        return "sem_metas"
    if livre is None:
        return "sem_tempo_livre"
    if all(m["concluida"] for m in metas):
        return "todas_cumpridas"
    if livre[i] == 0:
        return "folga"
    if estudado_hoje > 0 and livre_hoje < 15:
        return "tempo_usado"
    return "plano"


def calcular_hoje(usuario, hoje):
    """Monta a resposta de GET /api/hoje. Usa as mesmas funções do banco das outras rotas."""
    materias_pessoa = banco.listar_materias(usuario["id"])
    metas_pessoa = [metas.como_json(l) for l in banco.listar_metas(usuario["id"])]
    livre = banco.ler_tempo_livre(usuario["id"])
    # Registros dos últimos 7 dias (só da pessoa, até hoje). A semana inteira cabe nesses 7 dias.
    ultimos = banco.listar_registros(usuario["id"])
    estudado_hoje = sum(r[4] for r in ultimos if r[5] == hoje.isoformat())
    segunda = (hoje - timedelta(days=hoje.weekday())).isoformat()
    semana_min = sum(r[4] for r in ultimos if r[5] >= segunda)  # de segunda até hoje

    i = hoje.weekday()
    livre_dia = None if livre is None else livre[i]
    livre_hoje = None if livre is None else max(0, livre[i] - estudado_hoje)
    estado = escolher_estado(bool(materias_pessoa), metas_pessoa, livre, i, livre_hoje, estudado_hoje)

    blocos = []
    if estado == "plano":
        blocos = montar_blocos([m for m in metas_pessoa if m["tipo"] == "tempo"], livre, i, estudado_hoje)
    tarefas = [{"meta_id": m["id"], "materia_id": m["materia_id"], "descricao": m["descricao"],
                "materia_nome": m["materia_nome"], "materia_cor": m["materia_cor"]}
               for m in metas_pessoa if m["tipo"] == "tarefa" and not m["concluida"]]
    return {"nome": usuario["nome"], "hoje": hoje.isoformat(), "estado": estado,
            "livre_dia": livre_dia, "livre_hoje": livre_hoje, "blocos": blocos, "tarefas": tarefas,
            "sequencia": calcular_sequencia(usuario["id"], hoje), "semana_min": semana_min}


@router.get("/api/hoje")
async def plano_de_hoje(request: Request):
    usuario = await conta.sessao_atual(request)
    resposta = await run_in_threadpool(calcular_hoje, usuario, banco.hoje())
    return JSONResponse(content=resposta)


@router.get("/api/progresso")
async def progresso(request: Request):
    usuario = await conta.sessao_atual(request)
    hoje = banco.hoje()
    # As listas vêm das mesmas funções de GET /api/metas e GET /api/registros.
    linhas_metas = await run_in_threadpool(banco.listar_metas, usuario["id"])
    linhas_registros = await run_in_threadpool(banco.listar_registros, usuario["id"])
    sequencia = await run_in_threadpool(calcular_sequencia, usuario["id"], hoje)
    return JSONResponse(content={
        "metas": [metas.como_json(l) for l in linhas_metas],
        "sequencia": sequencia,
        "registros": [registros.como_json(l) for l in linhas_registros],
    })
