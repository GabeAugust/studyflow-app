"""Rotas dos registros de estudo (plano 6.8). Todas exigem sessão e só mexem nos registros da pessoa."""
import re
from datetime import date, timedelta

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, Response
from starlette.concurrency import run_in_threadpool

import banco
import conta
import materias
import metas

router = APIRouter()

MSG_TEMPO_FORA = "Use de 5 minutos a 12 horas."
MSG_DIA_INVALIDO = "Escolha hoje ou um dos últimos 6 dias."


def como_json(linha):
    """Linha do banco vira o objeto registro da API."""
    id_, materia_id, materia_nome, materia_cor, minutos, dia = linha
    return {"id": id_, "materia_id": materia_id, "materia_nome": materia_nome,
            "materia_cor": materia_cor, "minutos": minutos, "dia": dia}


def ler_dia(texto):
    """Data AAAA-MM-DD (só dígitos ASCII) como date, ou None se não for uma data válida."""
    if not isinstance(texto, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", texto):
        return None
    try:
        return date.fromisoformat(texto)
    except ValueError:
        return None


@router.get("/api/registros")
async def listar(request: Request):
    usuario = await conta.sessao_atual(request)
    linhas = await run_in_threadpool(banco.listar_registros, usuario["id"])
    return JSONResponse(content=[como_json(l) for l in linhas])


@router.post("/api/registros")
async def criar(request: Request):
    usuario = await conta.sessao_atual(request)
    corpo = await conta.ler_json(request)
    if not isinstance(corpo, dict):
        raise conta.DadosInvalidos()
    materia_id, minutos, dia = corpo.get("materia_id"), corpo.get("minutos"), ler_dia(corpo.get("dia"))
    meta_id = corpo.get("concluir_meta_id")  # opcional (null conta como ausente)
    # type(x) is int: true, false e 30.5 não valem.
    if type(materia_id) is not int or type(minutos) is not int or dia is None:
        raise conta.DadosInvalidos()
    if meta_id is not None and type(meta_id) is not int:
        raise conta.DadosInvalidos()
    if not 5 <= minutos <= 720:
        return conta.erro(422, "tempo_fora", MSG_TEMPO_FORA)
    hoje = banco.hoje()
    if dia > hoje or dia < hoje - timedelta(days=6):
        return conta.erro(422, "dia_invalido", MSG_DIA_INVALIDO)
    # Id fora do que o banco guarda: não existe.
    if not 1 <= materia_id <= metas.ID_MAXIMO or (meta_id is not None and not 1 <= meta_id <= metas.ID_MAXIMO):
        return materias.nao_encontrado()

    resultado, novo_id = await run_in_threadpool(
        banco.criar_registro, usuario["id"], materia_id, minutos, dia.isoformat(), meta_id)
    if resultado == "nao_encontrado":
        return materias.nao_encontrado()
    if resultado == "meta_invalida":
        raise conta.DadosInvalidos()
    linha = await run_in_threadpool(banco.buscar_registro, usuario["id"], novo_id)
    return JSONResponse(status_code=201, content=como_json(linha))


@router.delete("/api/registros/{registro_id}")
async def apagar(registro_id: str, request: Request):
    usuario = await conta.sessao_atual(request)
    numero = metas.id_da_url(registro_id)
    if numero is None:
        return materias.nao_encontrado()
    achou = await run_in_threadpool(banco.apagar_registro, usuario["id"], numero)
    if not achou:
        return materias.nao_encontrado()
    return Response(status_code=204)
