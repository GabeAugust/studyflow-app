"""Rotas das matérias (plano 6.5). Todas exigem sessão e só mexem nas matérias de quem está logado."""
import re

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, Response
from starlette.concurrency import run_in_threadpool

import banco
import conta

router = APIRouter()

TIPOS = ("faculdade", "curso", "projeto")
CORES = ("indigo", "verde", "ambar", "rosa", "azul", "laranja")
MSG_NOME_VAZIO = "Digite o nome da matéria."
MSG_NOME_LONGO = "Use até 60 caracteres."
MSG_NAO_ENCONTRADO = "Não encontramos este item."


def como_json(linha):
    """Linha do banco (id, nome, tipo, cor) vira o objeto da API."""
    return {"id": linha[0], "nome": linha[1], "tipo": linha[2], "cor": linha[3]}


def nao_encontrado():
    return conta.erro(404, "nao_encontrado", MSG_NAO_ENCONTRADO)


def numero_do_id(texto):
    """Id da URL como número, ou None se não for um número válido (vira 404)."""
    if not re.fullmatch(r"[0-9]{1,18}", texto):
        return None
    return int(texto)


async def ler_materia(request: Request):
    """Lê e valida {nome, tipo, cor}. Devolve (nome, tipo, cor) ou uma resposta de erro."""
    corpo = await conta.ler_json(request)
    if not isinstance(corpo, dict):
        raise conta.DadosInvalidos()
    nome, tipo, cor = corpo.get("nome"), corpo.get("tipo"), corpo.get("cor")
    # Campo faltando ou de outro tipo: dados_invalidos.
    if not all(isinstance(v, str) for v in (nome, tipo, cor)):
        raise conta.DadosInvalidos()
    nome = nome.strip()
    if not nome:
        return conta.erro(422, "nome_vazio", MSG_NOME_VAZIO)
    if len(nome) > 60:
        return conta.erro(422, "nome_longo", MSG_NOME_LONGO)
    if not conta.texto_seguro(nome) or tipo not in TIPOS or cor not in CORES:
        raise conta.DadosInvalidos()
    return nome, tipo, cor


@router.get("/api/materias")
async def listar(request: Request):
    usuario = await conta.sessao_atual(request)
    linhas = await run_in_threadpool(banco.listar_materias, usuario["id"])
    return JSONResponse(content=[como_json(l) for l in linhas])


@router.post("/api/materias")
async def criar(request: Request):
    usuario = await conta.sessao_atual(request)
    dados = await ler_materia(request)
    if isinstance(dados, Response):
        return dados
    novo_id = await run_in_threadpool(banco.criar_materia, usuario["id"], *dados)
    return JSONResponse(status_code=201, content=como_json((novo_id, *dados)))


@router.put("/api/materias/{materia_id}")
async def editar(materia_id: str, request: Request):
    usuario = await conta.sessao_atual(request)
    numero = numero_do_id(materia_id)
    if numero is None:
        return nao_encontrado()
    dados = await ler_materia(request)
    if isinstance(dados, Response):
        return dados
    achou = await run_in_threadpool(banco.editar_materia, usuario["id"], numero, *dados)
    if not achou:
        return nao_encontrado()
    return JSONResponse(content=como_json((numero, *dados)))


@router.delete("/api/materias/{materia_id}")
async def apagar(materia_id: str, request: Request):
    usuario = await conta.sessao_atual(request)
    numero = numero_do_id(materia_id)
    if numero is None:
        return nao_encontrado()
    achou = await run_in_threadpool(banco.apagar_materia, usuario["id"], numero)
    if not achou:
        return nao_encontrado()
    return Response(status_code=204)
