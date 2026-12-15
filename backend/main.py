"""API do StudyFlow: conta e sessão, e a exclusão da lista de espera."""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException

import banco
import conta
import materias
import metas
import plano
import registros
import tempo_livre

MSG_INVALIDO = "Confira o e-mail. O formato certo é voce@exemplo.com."
MSG_EXCLUIDO = "Pronto. Se este e-mail estava na lista, os dados foram apagados."
MSG_DADOS = "Confira os dados e tente de novo."
MSG_NAO_ENCONTRADO = "Não encontramos este item."
MSG_INDISPONIVEL = "Não foi possível fazer sua inscrição. Tente de novo em instantes."



@asynccontextmanager
async def lifespan(app):
    # Ao iniciar, cria as tabelas. Se o banco estiver fora do ar, a API sobe mesmo
    # assim e tenta de novo no próximo pedido.
    try:
        await run_in_threadpool(banco.criar_tabelas)
    except banco.BancoIndisponivel:
        pass
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(conta.router)
app.include_router(materias.router)
app.include_router(metas.router)
app.include_router(plano.router)
app.include_router(registros.router)
app.include_router(tempo_livre.router)


erro = conta.erro  # todo erro tem o formato {"erro", "mensagem"}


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


@app.exception_handler(conta.DadosInvalidos)
async def dados_invalidos(request: Request, exc: conta.DadosInvalidos):
    return erro(422, "dados_invalidos", MSG_DADOS)


@app.exception_handler(conta.SemSessao)
async def sem_sessao(request: Request, exc: conta.SemSessao):
    return erro(401, "sem_sessao", conta.MSG_SEM_SESSAO)


# Banco fora do ar: 503 sem nenhum detalhe do erro.
@app.exception_handler(banco.BancoIndisponivel)
async def indisponivel(request: Request, exc: banco.BancoIndisponivel):
    return erro(503, "indisponivel", MSG_INDISPONIVEL)


@app.post("/api/exclusao")
async def excluir(request: Request):
    # Sem Content-Type JSON ou com JSON quebrado: 422 dados_invalidos.
    corpo = await conta.ler_json(request)
    email = conta.normalizar_email(corpo.get("email") if isinstance(corpo, dict) else None)
    if email is None:
        return erro(422, "email_invalido", MSG_INVALIDO)

    await run_in_threadpool(banco.apagar_inscrito, email)
    # A resposta é igual esteja o e-mail na lista ou não. O e-mail não vai para o registro.
    return {"mensagem": MSG_EXCLUIDO}
