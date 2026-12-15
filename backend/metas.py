"""Rotas das metas da semana (plano 6.6). Todas exigem sessão e só enxergam as metas da pessoa, na semana atual."""
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, Response
from starlette.concurrency import run_in_threadpool

import banco
import conta
import materias

router = APIRouter()

MSG_TEMPO_FORA = "Escolha entre 15 minutos e 40 horas."
MSG_TAREFA_VAZIA = "Descreva a tarefa."
MSG_TAREFA_LONGA = "Use até 80 caracteres."
MSG_NADA_PARA_REPETIR = "A semana passada não tem metas para copiar."
ID_MAXIMO = 2**63 - 1  # maior id que o banco guarda


def como_json(linha):
    """Linha do banco vira o objeto meta da API."""
    id_, materia_id, materia_nome, materia_cor, tipo, alvo_min, descricao, concluida, feito = linha
    meta = {"id": id_, "materia_id": materia_id, "materia_nome": materia_nome, "materia_cor": materia_cor,
            "tipo": tipo, "alvo_min": alvo_min, "descricao": descricao}
    if tipo == "tempo":
        # feito = soma dos registros da matéria na semana (nunca é guardado)
        meta.update(feito_min=int(feito), concluida=feito >= alvo_min)
    else:
        meta.update(feito_min=None, concluida=bool(concluida))
    return meta


def e_inteiro(valor):
    """True para número inteiro de verdade (True e False não valem, 30.0 também não)."""
    return isinstance(valor, int) and not isinstance(valor, bool)


async def ler_meta(request: Request):
    """Lê e valida o corpo de POST e PUT. Devolve (materia_id, tipo, alvo_min, descricao) ou uma resposta de erro."""
    corpo = await conta.ler_json(request)
    if not isinstance(corpo, dict):
        raise conta.DadosInvalidos()
    materia_id, tipo = corpo.get("materia_id"), corpo.get("tipo")
    alvo_min, descricao = corpo.get("alvo_min"), corpo.get("descricao")
    if not e_inteiro(materia_id) or tipo not in ("tempo", "tarefa"):
        raise conta.DadosInvalidos()
    if tipo == "tempo":
        # Meta de tempo: precisa de alvo_min inteiro; descricao não pode vir preenchida.
        if not e_inteiro(alvo_min) or descricao is not None:
            raise conta.DadosInvalidos()
        if not 15 <= alvo_min <= 2400:
            return conta.erro(422, "tempo_fora", MSG_TEMPO_FORA)
        return materia_id, tipo, alvo_min, None
    # Meta de tarefa: precisa de descricao em texto; alvo_min não pode vir preenchido.
    if not isinstance(descricao, str) or alvo_min is not None:
        raise conta.DadosInvalidos()
    descricao = descricao.strip()
    if not descricao:
        return conta.erro(422, "tarefa_vazia", MSG_TAREFA_VAZIA)
    if len(descricao) > 80:
        return conta.erro(422, "tarefa_longa", MSG_TAREFA_LONGA)
    if not conta.texto_seguro(descricao):
        raise conta.DadosInvalidos()
    return materia_id, tipo, None, descricao


def id_da_url(texto):
    """Id da meta na URL, ou None se não for um número válido (vira 404)."""
    numero = materias.numero_do_id(texto)
    return numero if numero is not None and numero <= ID_MAXIMO else None


@router.get("/api/metas")
async def listar(request: Request):
    usuario = await conta.sessao_atual(request)
    inicio, fim = banco.semana_atual()
    linhas = await run_in_threadpool(banco.listar_metas, usuario["id"])
    return JSONResponse(content={"semana_inicio": inicio, "semana_fim": fim,
                                 "metas": [como_json(l) for l in linhas]})


@router.post("/api/metas")
async def criar(request: Request):
    usuario = await conta.sessao_atual(request)
    dados = await ler_meta(request)
    if isinstance(dados, Response):
        return dados
    if not 1 <= dados[0] <= ID_MAXIMO:
        return materias.nao_encontrado()
    novo_id = await run_in_threadpool(banco.criar_meta, usuario["id"], *dados)
    if novo_id is None:  # matéria que não existe ou é de outra pessoa
        return materias.nao_encontrado()
    linha = await run_in_threadpool(banco.buscar_meta, usuario["id"], novo_id)
    return JSONResponse(status_code=201, content=como_json(linha))


@router.post("/api/metas/repetir")
async def repetir(request: Request):
    # Sem corpo: se vier algum, é ignorado (e o Content-Type não importa).
    usuario = await conta.sessao_atual(request)
    copiadas = await run_in_threadpool(banco.repetir_metas, usuario["id"])
    if copiadas is None:
        return conta.erro(409, "nada_para_repetir", MSG_NADA_PARA_REPETIR)
    return JSONResponse(content={"copiadas": copiadas})


@router.put("/api/metas/{meta_id}")
async def editar(meta_id: str, request: Request):
    usuario = await conta.sessao_atual(request)
    numero = id_da_url(meta_id)
    if numero is None:
        return materias.nao_encontrado()
    dados = await ler_meta(request)
    if isinstance(dados, Response):
        return dados
    if not 1 <= dados[0] <= ID_MAXIMO:
        return materias.nao_encontrado()
    achou = await run_in_threadpool(banco.editar_meta, usuario["id"], numero, *dados)
    if not achou:
        return materias.nao_encontrado()
    linha = await run_in_threadpool(banco.buscar_meta, usuario["id"], numero)
    return JSONResponse(content=como_json(linha))


@router.patch("/api/metas/{meta_id}/concluida")
async def marcar(meta_id: str, request: Request):
    usuario = await conta.sessao_atual(request)
    numero = id_da_url(meta_id)
    if numero is None:
        return materias.nao_encontrado()
    corpo = await conta.ler_json(request)
    if not isinstance(corpo, dict) or not isinstance(corpo.get("concluida"), bool):
        raise conta.DadosInvalidos()
    linha = await run_in_threadpool(banco.buscar_meta, usuario["id"], numero)
    if linha is None:
        return materias.nao_encontrado()
    if linha[4] == "tempo":  # só meta de tarefa é marcada à mão
        raise conta.DadosInvalidos()
    await run_in_threadpool(banco.marcar_meta, usuario["id"], numero, corpo["concluida"])
    linha = await run_in_threadpool(banco.buscar_meta, usuario["id"], numero)
    if linha is None:
        return materias.nao_encontrado()
    return JSONResponse(content=como_json(linha))


@router.delete("/api/metas/{meta_id}")
async def apagar(meta_id: str, request: Request):
    usuario = await conta.sessao_atual(request)
    numero = id_da_url(meta_id)
    if numero is None:
        return materias.nao_encontrado()
    achou = await run_in_threadpool(banco.apagar_meta, usuario["id"], numero)
    if not achou:
        return materias.nao_encontrado()
    return Response(status_code=204)
