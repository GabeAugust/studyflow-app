"""API do StudyFlow. Por enquanto só a exclusão da lista de espera."""
import re

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException

import banco

# Formato aceito de e-mail (já em minúsculas).
EMAIL_REGEX = r"[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}"

MSG_INVALIDO = "Confira o e-mail. O formato certo é voce@exemplo.com."
MSG_EXCLUIDO = "Pronto. Se este e-mail estava na lista, os dados foram apagados."
MSG_DADOS = "Confira os dados e tente de novo."
MSG_NAO_ENCONTRADO = "Não encontramos este item."
MSG_INDISPONIVEL = "Não foi possível fazer sua inscrição. Tente de novo em instantes."

app = FastAPI()


def erro(status, codigo, mensagem):
    """Todo erro tem o formato {"erro", "mensagem"}."""
    return JSONResponse(status_code=status, content={"erro": codigo, "mensagem": mensagem})


# Nada de /api/* fica guardado em cache (vale também para erros).
@app.middleware("http")
async def sem_cache(request: Request, call_next):
    resposta = await call_next(request)
    if request.url.path.startswith("/api/"):
        resposta.headers["Cache-Control"] = "no-store"
    return resposta


@app.exception_handler(RequestValidationError)
async def validacao(request: Request, exc: RequestValidationError):
    return erro(422, "dados_invalidos", MSG_DADOS)


# Rota que não existe (ou método errado) também usa o formato de erro.
@app.exception_handler(HTTPException)
async def http_erro(request: Request, exc: HTTPException):
    if exc.status_code == 404:
        return erro(404, "nao_encontrado", MSG_NAO_ENCONTRADO)
    return erro(exc.status_code, "metodo_invalido", "Esta rota não aceita este método.")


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


@app.post("/api/exclusao")
async def excluir(request: Request):
    # Lemos o corpo à mão para tratar JSON quebrado e tipos errados.
    try:
        corpo = await request.json()
    except Exception:
        return erro(422, "dados_invalidos", MSG_DADOS)
    email = normalizar(corpo.get("email") if isinstance(corpo, dict) else None)
    if email is None:
        return erro(422, "email_invalido", MSG_INVALIDO)

    await run_in_threadpool(banco.apagar_inscrito, email)
    # A resposta é igual esteja o e-mail na lista ou não. O e-mail não vai para o registro.
    return {"mensagem": MSG_EXCLUIDO}
