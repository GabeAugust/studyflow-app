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
