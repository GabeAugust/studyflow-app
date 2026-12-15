"""Conta e sessão: criar conta, ver a conta e sair. Também as peças que as outras rotas reutilizam."""
import hashlib
import os
import re
import secrets
from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher
from fastapi import APIRouter, Request, Response
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

import banco

router = APIRouter()
hasher = PasswordHasher()  # Argon2id, com os padrões da biblioteca

COOKIE = "sessao"
DIAS = 30  # vida da sessão e do cookie

# Formato aceito de e-mail (já em minúsculas).
EMAIL_REGEX = r"[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}"

MSG_DADOS = "Confira os dados e tente de novo."
MSG_NOME_VAZIO = "Digite como podemos te chamar."
MSG_EMAIL = "Confira o e-mail. O formato certo é voce@exemplo.com."
MSG_SENHA_CURTA = "A senha precisa ter pelo menos 10 caracteres."
MSG_REPETIDO = "Já existe uma conta com este e-mail. Entre com sua senha."
MSG_SEM_SESSAO = "Sua sessão terminou. Entre de novo."


def erro(status, codigo, mensagem):
    """Todo erro tem o formato {"erro", "mensagem"}."""
    return JSONResponse(status_code=status, content={"erro": codigo, "mensagem": mensagem})


class DadosInvalidos(Exception):
    """Corpo fora do contrato: vira 422 dados_invalidos."""


class SemSessao(Exception):
    """Sem cookie, cookie vencido ou desconhecido: vira 401 sem_sessao."""


async def ler_json(request: Request):
    """Lê o corpo JSON. Sem Content-Type application/json, ou com JSON quebrado: DadosInvalidos."""
    tipo = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if tipo != "application/json":
        raise DadosInvalidos()
    try:
        return await request.json()
    except Exception:
        raise DadosInvalidos() from None


def normalizar_email(email):
    """Devolve o e-mail limpo, ou None se for inválido."""
    if not isinstance(email, str):
        return None
    email = email.strip().lower()
    if len(email) > 254 or not re.fullmatch(EMAIL_REGEX, email):
        return None
    return email


def texto_seguro(valor):
    """True se o texto pode ir para o banco (sem caractere nulo nem surrogate solto)."""
    try:
        valor.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return "\x00" not in valor


def hash_da_sessao(valor):
    """O banco guarda só o SHA-256 do valor do cookie."""
    return hashlib.sha256(valor.encode()).hexdigest()


def atributos_do_cookie():
    return {
        "httponly": True,
        "samesite": "lax",
        "path": "/",
        "secure": bool(os.environ.get("VERCEL")),  # Secure só na Vercel (https)
    }


async def abrir_sessao(resposta: Response, usuario_id):
    """Sorteia o valor, guarda o hash no banco e põe o cookie na resposta."""
    valor = secrets.token_urlsafe(32)
    vence = (datetime.now(timezone.utc) + timedelta(days=DIAS)).isoformat()
    await run_in_threadpool(banco.criar_sessao_usuario, hash_da_sessao(valor), usuario_id, vence)
    resposta.set_cookie(COOKIE, valor, max_age=DIAS * 24 * 3600, **atributos_do_cookie())


async def sessao_atual(request: Request):
    """Para as rotas com login: devolve {"id", "nome", "email"} ou levanta SemSessao (401)."""
    valor = request.cookies.get(COOKIE)
    if not valor:
        raise SemSessao()
    linha = await run_in_threadpool(banco.usuario_da_sessao, hash_da_sessao(valor))
    if linha is None:
        raise SemSessao()
    return {"id": linha[0], "nome": linha[1], "email": linha[2]}


@router.post("/api/conta")
async def criar_conta(request: Request):
    corpo = await ler_json(request)
    if not isinstance(corpo, dict):
        raise DadosInvalidos()
    nome, email, senha = corpo.get("nome"), corpo.get("email"), corpo.get("senha")
    # Campo faltando ou de outro tipo: dados_invalidos.
    if not all(isinstance(v, str) for v in (nome, email, senha)):
        raise DadosInvalidos()
    nome = nome.strip()
    if not nome:
        return erro(422, "nome_vazio", MSG_NOME_VAZIO)
    if len(nome) > 60 or len(senha) > 128 or not texto_seguro(nome) or not texto_seguro(senha):
        raise DadosInvalidos()
    email = normalizar_email(email)
    if email is None:
        return erro(422, "email_invalido", MSG_EMAIL)
    if len(senha) < 10:
        return erro(422, "senha_curta", MSG_SENHA_CURTA)

    senha_hash = await run_in_threadpool(hasher.hash, senha)
    try:
        usuario_id = await run_in_threadpool(banco.criar_usuario, nome, email, senha_hash)
    except banco.EmailRepetido:
        return erro(409, "email_repetido", MSG_REPETIDO)
    resposta = JSONResponse(status_code=201, content={"nome": nome, "email": email})
    await abrir_sessao(resposta, usuario_id)
    return resposta


@router.get("/api/conta")
async def ver_conta(request: Request):
    usuario = await sessao_atual(request)
    return {"nome": usuario["nome"], "email": usuario["email"]}


@router.delete("/api/sessao")
async def sair(request: Request):
    valor = request.cookies.get(COOKIE)
    if valor:
        await run_in_threadpool(banco.apagar_sessao_usuario, hash_da_sessao(valor))
    resposta = Response(status_code=204)
    resposta.delete_cookie(COOKIE, **atributos_do_cookie())
    return resposta
