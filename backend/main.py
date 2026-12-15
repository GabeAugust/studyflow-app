"""API da lista de espera do StudyFlow."""
import re
import secrets
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

import banco
import painel

# Formato aceito de e-mail (já em minúsculas).
EMAIL_REGEX = r"[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}"

MSG_INVALIDO = "Confira o e-mail. O formato certo é voce@exemplo.com."
MSG_REPETIDO = "Este e-mail já está na lista. Agora é só esperar!"
MSG_SUCESSO = "Pronto, você está na lista! Vamos avisar por e-mail quando o StudyFlow chegar."
MSG_EXCLUIDO = "Pronto. Se este e-mail estava na lista, os dados foram apagados."
MSG_SEM_CONVITE = "Não encontramos este convite. Confira o link."
MSG_RESPOSTA = "Não foi possível salvar sua resposta. Tente de novo."
MSG_RESPOSTA_OK = "Obrigado! Sua resposta foi salva."
OPCOES = ("faculdade", "curso_tecnico", "bootcamp", "conta_propria")
MSG_INDISPONIVEL = "Não foi possível fazer sua inscrição. Tente de novo em instantes."


@asynccontextmanager
async def lifespan(app):
    # Ao iniciar, cria a tabela. Se o banco estiver fora do ar, a API sobe mesmo
    # assim e tenta de novo no próximo pedido.
    try:
        await run_in_threadpool(banco.criar_tabela)
    except banco.BancoIndisponivel:
        pass
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(painel.router)


# Nada do painel fica guardado em cache (vale também para erros).
@app.middleware("http")
async def sem_cache_no_painel(request: Request, call_next):
    resposta = await call_next(request)
    if request.url.path.startswith("/api/painel"):
        resposta.headers["Cache-Control"] = "no-store"
    return resposta


def erro(status, codigo, mensagem):
    return JSONResponse(status_code=status, content={"erro": codigo, "mensagem": mensagem})


# Troca o 422 padrão do FastAPI pelo formato do contrato.
@app.exception_handler(RequestValidationError)
async def validacao(request: Request, exc: RequestValidationError):
    return erro(422, "email_invalido", MSG_INVALIDO)


# Banco fora do ar: 503 sem nenhum detalhe do erro.
@app.exception_handler(banco.BancoIndisponivel)
async def indisponivel(request: Request, exc: banco.BancoIndisponivel):
    return erro(503, "indisponivel", MSG_INDISPONIVEL)


def normalizar(email):
    """Devolve o e-mail limpo, ou None se for inválido."""
    if not isinstance(email, str):
        return None
    email = email.strip().lower()
    if len(email) > 254 or not re.fullmatch(EMAIL_REGEX, email):
        return None
    return email


@app.post("/api/inscritos")
async def criar_inscrito(request: Request):
    # Lemos o corpo à mão para tratar JSON quebrado e tipos errados.
    try:
        corpo = await request.json()
    except Exception:
        return erro(422, "email_invalido", MSG_INVALIDO)
    email = normalizar(corpo.get("email") if isinstance(corpo, dict) else None)
    if email is None:
        return erro(422, "email_invalido", MSG_INVALIDO)

    # origem e convite são opcionais. Valor estranho nunca impede a inscrição:
    # a origem cai em "direto" e o convite é ignorado.
    origem = corpo.get("origem")
    origem = origem if origem in ("linkedin", "instagram") else "direto"
    convite = corpo.get("convite")
    # Só o formato exato do código (16 caracteres de 0-9 e a-f) é aceito.
    convite = convite if isinstance(convite, str) and re.fullmatch(r"[0-9a-f]{16}", convite) else None

    # A chave é particular e só aparece nesta resposta. O banco guarda só o código.
    chave = secrets.token_urlsafe(24)
    codigo = banco.codigo_da_chave(chave)
    try:
        await run_in_threadpool(banco.inserir_inscrito, email, codigo, origem, convite)
    except banco.EmailRepetido:
        return erro(409, "email_repetido", MSG_REPETIDO)
    return JSONResponse(
        status_code=201,
        content={"email": email, "mensagem": MSG_SUCESSO, "codigo": codigo, "chave": chave},
    )


@app.post("/api/exclusao")
async def excluir(request: Request):
    # Mesma leitura e limpeza do e-mail da inscrição.
    try:
        corpo = await request.json()
    except Exception:
        return erro(422, "email_invalido", MSG_INVALIDO)
    email = normalizar(corpo.get("email") if isinstance(corpo, dict) else None)
    if email is None:
        return erro(422, "email_invalido", MSG_INVALIDO)

    await run_in_threadpool(banco.apagar_inscrito, email)
    # A resposta é igual esteja o e-mail na lista ou não. O e-mail não vai para o registro.
    return {"mensagem": MSG_EXCLUIDO}


@app.post("/api/convites")
async def consultar_convites(request: Request):
    # Qualquer coisa fora do formato de uma chave (32 caracteres de URL segura) é 404.
    # Isso também recusa o código público (16 caracteres) no lugar da chave.
    try:
        corpo = await request.json()
    except Exception:
        return erro(404, "convite_nao_encontrado", MSG_SEM_CONVITE)
    chave = corpo.get("chave") if isinstance(corpo, dict) else None
    if not isinstance(chave, str) or not re.fullmatch(r"[A-Za-z0-9_-]{32}", chave):
        return erro(404, "convite_nao_encontrado", MSG_SEM_CONVITE)

    codigo = banco.codigo_da_chave(chave)
    total = await run_in_threadpool(banco.total_de_convites, codigo)
    if total is None:
        return erro(404, "convite_nao_encontrado", MSG_SEM_CONVITE)
    # Só o código e o total: nunca e-mail nem a chave.
    return {"codigo": codigo, "total": total}


@app.post("/api/convite-existe")
async def convite_existe(request: Request):
    # Qualquer entrada ruim vira {"existe": false}; só o banco fora do ar dá 503.
    try:
        corpo = await request.json()
    except Exception:
        return {"existe": False}
    codigo = corpo.get("codigo") if isinstance(corpo, dict) else None
    if not isinstance(codigo, str) or not re.fullmatch(r"[0-9a-f]{16}", codigo):
        return {"existe": False}
    # Só responde se existe: nunca e-mail, total nem outro dado.
    return {"existe": await run_in_threadpool(banco.codigo_existe, codigo)}


@app.post("/api/resposta")
async def salvar_resposta(request: Request):
    # JSON quebrado ou corpo que não é objeto: 422.
    try:
        corpo = await request.json()
    except Exception:
        return erro(422, "resposta_invalida", MSG_RESPOSTA)
    if not isinstance(corpo, dict):
        return erro(422, "resposta_invalida", MSG_RESPOSTA)
    # Primeiro a chave (mesma regra da consulta de convites): chave ruim é 404.
    chave = corpo.get("chave")
    if not isinstance(chave, str) or not re.fullmatch(r"[A-Za-z0-9_-]{32}", chave):
        return erro(404, "convite_nao_encontrado", MSG_SEM_CONVITE)
    resposta = corpo.get("resposta")
    if not isinstance(resposta, str) or resposta not in OPCOES:
        # Chave de quem apagou os dados também é 404, mesmo com resposta ruim.
        codigo = banco.codigo_da_chave(chave)
        if not await run_in_threadpool(banco.codigo_existe, codigo):
            return erro(404, "convite_nao_encontrado", MSG_SEM_CONVITE)
        return erro(422, "resposta_invalida", MSG_RESPOSTA)

    achou = await run_in_threadpool(banco.guardar_resposta, banco.codigo_da_chave(chave), resposta)
    if not achou:
        return erro(404, "convite_nao_encontrado", MSG_SEM_CONVITE)
    return {"mensagem": MSG_RESPOSTA_OK}
