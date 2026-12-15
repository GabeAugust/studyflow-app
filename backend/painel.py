"""Painel com senha: entrar e sair. A senha vem só da variável PAINEL_SENHA."""
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Request, Response
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

import banco

router = APIRouter()

COOKIE = "painel"
SESSAO = timedelta(hours=8)  # a sessão vale 8 horas
COOKIE_DIAS = 7  # o cookie dura mais, para a API saber dizer "acesso terminou"

MSG_SENHA = "Senha incorreta. Tente de novo."
MSG_SEM_ACESSO = "Entre com a senha para ver o painel."
MSG_ACESSO_TERMINOU = "Seu acesso terminou. Entre de novo."
MSG_MUITAS = "Muitas tentativas. Espere um pouco e tente de novo."
MAX_ERROS = 10  # senhas erradas permitidas em 15 minutos (contagem geral)
MSG_INDISPONIVEL = "Não foi possível fazer sua inscrição. Tente de novo em instantes."


def erro(status, codigo, mensagem):
    return JSONResponse(status_code=status, content={"erro": codigo, "mensagem": mensagem})


def hash_da_sessao(valor):
    """O banco guarda só o SHA-256 do valor do cookie."""
    return hashlib.sha256(valor.encode()).hexdigest()


def senha_certa(tentativa, senha):
    """Compara em tempo constante. Qualquer valor estranho é senha errada."""
    if not isinstance(tentativa, str) or not tentativa:
        return False
    try:
        return hmac.compare_digest(tentativa.encode("utf-8"), senha.encode("utf-8"))
    except Exception:
        return False


def atributos_do_cookie():
    return {
        "httponly": True,
        "samesite": "strict",
        "path": "/api/painel",
        "secure": bool(os.environ.get("VERCEL")),  # Secure só na Vercel (https)
    }


@router.post("/api/painel/entrar")
async def entrar(request: Request):
    senha = os.environ.get("PAINEL_SENHA")
    if not senha:
        # Sem senha configurada o painel fica fechado: nunca há senha padrão.
        return erro(503, "indisponivel", MSG_INDISPONIVEL)
    # Bloqueado: nem olha a senha, não cria sessão e não conta como novo erro.
    if await run_in_threadpool(banco.erros_recentes) >= MAX_ERROS:
        return erro(429, "muitas_tentativas", MSG_MUITAS)
    try:
        corpo = await request.json()
    except Exception:
        corpo = None
    tentativa = corpo.get("senha") if isinstance(corpo, dict) else None
    if not senha_certa(tentativa, senha):
        await run_in_threadpool(banco.registrar_erro)
        return erro(401, "senha_incorreta", MSG_SENHA)

    # Valor sorteado: vai para o cookie. No banco vai só o hash e o vencimento.
    valor = secrets.token_urlsafe(32)
    vence = (datetime.now(timezone.utc) + SESSAO).isoformat()
    await run_in_threadpool(banco.criar_sessao, hash_da_sessao(valor), vence)

    resposta = Response(status_code=204)
    resposta.set_cookie(COOKIE, valor, max_age=COOKIE_DIAS * 24 * 3600, **atributos_do_cookie())
    return resposta


@router.post("/api/painel/sair")
async def sair(request: Request):
    if not os.environ.get("PAINEL_SENHA"):
        return erro(503, "indisponivel", MSG_INDISPONIVEL)
    valor = request.cookies.get(COOKIE)
    if valor:
        await run_in_threadpool(banco.apagar_sessao, hash_da_sessao(valor))
    resposta = Response(status_code=204)
    resposta.delete_cookie(COOKIE, **atributos_do_cookie())
    return resposta


BRASILIA = timezone(timedelta(hours=-3))  # o dia do painel é o de Brasília (UTC-3)
ORIGENS = ("linkedin", "instagram", "indicacao", "direto")
ESTUDOS = ("faculdade", "curso_tecnico", "bootcamp", "conta_propria")


def montar_numeros(linhas):
    """Conta tudo a partir das linhas (criado_em, origem, convidado_por, resposta)."""
    por_dia = {}
    origens = dict.fromkeys(ORIGENS, 0)
    estudos = dict.fromkeys(ESTUDOS, 0)
    estudos["sem_resposta"] = 0
    convidadores = set()
    for criado_em, origem, convidado_por, resposta in linhas:
        dia = datetime.fromisoformat(criado_em).astimezone(BRASILIA).strftime("%Y-%m-%d")
        por_dia[dia] = por_dia.get(dia, 0) + 1
        if origem in origens:
            origens[origem] += 1
        if convidado_por:
            convidadores.add(convidado_por)
        estudos[resposta if resposta in ESTUDOS else "sem_resposta"] += 1
    return {
        "total": len(linhas),
        "por_dia": [{"dia": d, "total": por_dia[d]} for d in sorted(por_dia, reverse=True)],
        "origens": origens,
        "indicacoes": {"inscritos": origens["indicacao"], "pessoas": len(convidadores)},
        "estudos": estudos,
    }


@router.get("/api/painel")
async def numeros(request: Request):
    if not os.environ.get("PAINEL_SENHA"):
        return erro(503, "indisponivel", MSG_INDISPONIVEL)
    valor = request.cookies.get(COOKIE)
    if not valor:
        return erro(401, "sem_acesso", MSG_SEM_ACESSO)
    vence = await run_in_threadpool(banco.vencimento_da_sessao, hash_da_sessao(valor))
    if vence is None:
        return erro(401, "sem_acesso", MSG_SEM_ACESSO)
    if datetime.fromisoformat(vence) <= datetime.now(timezone.utc):
        return erro(401, "acesso_terminou", MSG_ACESSO_TERMINOU)
    linhas = await run_in_threadpool(banco.dados_do_painel)
    return montar_numeros(linhas)
