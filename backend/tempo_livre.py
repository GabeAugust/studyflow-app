"""Rotas do tempo livre (plano 6.7): quantos minutos a pessoa tem para estudar em cada dia."""
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

import banco
import conta

router = APIRouter()

MSG_FORA_DO_LIMITE = "Use de 0 a 720 minutos por dia."


@router.get("/api/tempo-livre")
async def ler(request: Request):
    usuario = await conta.sessao_atual(request)
    dias = await run_in_threadpool(banco.ler_tempo_livre, usuario["id"])
    return JSONResponse(content={"dias": dias})  # None vira null: nunca salvou


@router.put("/api/tempo-livre")
async def salvar(request: Request):
    usuario = await conta.sessao_atual(request)
    corpo = await conta.ler_json(request)
    dias = corpo.get("dias") if isinstance(corpo, dict) else None
    # Precisa ser uma lista de 7 inteiros. type(x) is int deixa de fora true/false e 30.5.
    if not isinstance(dias, list) or len(dias) != 7 or not all(type(x) is int for x in dias):
        raise conta.DadosInvalidos()
    if any(x < 0 or x > 720 for x in dias):
        return conta.erro(422, "fora_do_limite", MSG_FORA_DO_LIMITE)
    await run_in_threadpool(banco.salvar_tempo_livre, usuario["id"], dias)
    return JSONResponse(content={"dias": dias})
