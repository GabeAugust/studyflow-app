// Chamadas à API. Endereço relativo: o Vite (ou o site publicado) repassa /api.
import { irParaEntrarSemSessao } from "./navegacao.jsx";

// Pede a exclusão dos dados. O e-mail vai no corpo, nunca no endereço.
// Devolve "ok" (200), "invalido" (422) ou "falha" (503, outro status ou sem conexão).
export async function apagarDados(email) {
  try {
    const resposta = await fetch("/api/exclusao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (resposta.status === 200) return "ok";
    if (resposta.status === 422) return "invalido";
    return "falha";
  } catch {
    return "falha";
  }
}

// Confere se há sessão (o cookie vai sozinho, na mesma origem).
// Devolve { estado: "ok", nome }, { estado: "sem_sessao" } (401) ou { estado: "falha" }.
export async function lerConta() {
  try {
    const resposta = await fetch("/api/conta", { credentials: "same-origin" });
    if (resposta.status === 401) return { estado: "sem_sessao" };
    if (resposta.status !== 200) return { estado: "falha" };
    const dados = await resposta.json();
    if (typeof dados.nome !== "string") return { estado: "falha" };
    return { estado: "ok", nome: dados.nome, email: dados.email };
  } catch {
    return { estado: "falha" }; // sem conexão ou resposta que não é JSON
  }
}

// Cria a conta. A senha vai só no corpo do pedido.
// Devolve { estado: "ok", nome }, { estado: "erro", codigo } (nome_vazio, email_invalido,
// email_repetido ou senha_curta) ou { estado: "falha" } (503, rede, dados_invalidos...).
export async function criarConta(nome, email, senha) {
  try {
    const resposta = await fetch("/api/conta", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome, email, senha }),
    });
    if (resposta.status === 201) {
      const dados = await resposta.json();
      return { estado: "ok", nome: dados.nome };
    }
    const dados = await resposta.json();
    if (["nome_vazio", "email_invalido", "email_repetido", "senha_curta"].includes(dados.erro)) {
      return { estado: "erro", codigo: dados.erro };
    }
    return { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Entra na conta. A senha vai só no corpo do pedido.
// Devolve "ok" (200), "incorretos" (401), "muitas" (429) ou "falha" (503, outro status, sem conexão).
export async function entrar(email, senha) {
  try {
    const resposta = await fetch("/api/sessao", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, senha }),
    });
    if (resposta.status === 200) return "ok";
    if (resposta.status === 401) return "incorretos";
    if (resposta.status === 429) return "muitas";
    return "falha";
  } catch {
    return "falha";
  }
}

// Jeito único de chamar a API a partir das telas do app (com sessão).
// Se a API responder 401, vai para /entrar com o aviso. Quem chama recebe a resposta de volta.
export async function chamarApi(url, opcoes = {}) {
  const resposta = await fetch(url, { credentials: "same-origin", ...opcoes });
  if (resposta.status === 401) irParaEntrarSemSessao();
  return resposta;
}

// Sai da conta (a API apaga a sessão e o cookie). Se a rede falhar, o resultado é o mesmo para a tela.
export async function sairDaConta() {
  try {
    await fetch("/api/sessao", { method: "DELETE", credentials: "same-origin" });
  } catch {
    // sem conexão: a tela volta para a página inicial do mesmo jeito
  }
}

// ---- Matérias (todas usam chamarApi: 401 vai para /entrar com o aviso) ----

// Devolve { estado: "ok", lista } ou { estado: "falha" }.
export async function listarMaterias() {
  try {
    const resposta = await chamarApi("/api/materias");
    if (resposta.status !== 200) return { estado: "falha" }; // 401 já foi tratado por chamarApi
    const lista = await resposta.json();
    return Array.isArray(lista) ? { estado: "ok", lista } : { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Cria (id vazio) ou edita (com id) uma matéria. dados: { nome, tipo, cor }.
// Devolve { estado: "ok" }, { estado: "erro", codigo } (nome_vazio ou nome_longo),
// { estado: "nao_encontrado" } (404) ou { estado: "falha" }.
export async function salvarMateria(id, dados) {
  try {
    const resposta = await chamarApi(id ? `/api/materias/${id}` : "/api/materias", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    if (resposta.status === 200 || resposta.status === 201) return { estado: "ok" };
    if (resposta.status === 404) return { estado: "nao_encontrado" };
    if (resposta.status === 422) {
      const corpo = await resposta.json();
      if (corpo.erro === "nome_vazio" || corpo.erro === "nome_longo") return { estado: "erro", codigo: corpo.erro };
    }
    return { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Apaga uma matéria. Devolve "ok" (204), "nao_encontrado" (404) ou "falha".
export async function apagarMateria(id) {
  try {
    const resposta = await chamarApi(`/api/materias/${id}`, { method: "DELETE" });
    if (resposta.status === 204) return "ok";
    if (resposta.status === 404) return "nao_encontrado";
    return "falha";
  } catch {
    return "falha";
  }
}

// ---- Metas da semana (todas usam chamarApi) ----

// Devolve { estado: "ok", dados: { semana_inicio, semana_fim, metas } } ou { estado: "falha" }.
export async function listarMetas() {
  try {
    const resposta = await chamarApi("/api/metas");
    if (resposta.status !== 200) return { estado: "falha" };
    const dados = await resposta.json();
    return Array.isArray(dados.metas) ? { estado: "ok", dados } : { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Cria (sem id) ou edita (com id) uma meta.
// dados: { materia_id, tipo, alvo_min } ou { materia_id, tipo, descricao }.
// Devolve { estado: "ok" }, { estado: "erro", codigo } (tempo_fora, tarefa_vazia, tarefa_longa),
// { estado: "nao_encontrado" } (404) ou { estado: "falha" }.
export async function salvarMeta(id, dados) {
  try {
    const resposta = await chamarApi(id ? `/api/metas/${id}` : "/api/metas", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    if (resposta.status === 200 || resposta.status === 201) return { estado: "ok" };
    if (resposta.status === 404) return { estado: "nao_encontrado" };
    if (resposta.status === 422) {
      const corpo = await resposta.json();
      if (["tempo_fora", "tarefa_vazia", "tarefa_longa"].includes(corpo.erro)) {
        return { estado: "erro", codigo: corpo.erro };
      }
    }
    return { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Marca ou desmarca uma meta de tarefa. Devolve { estado: "ok", meta }, { estado: "nao_encontrado" } ou { estado: "falha" }.
export async function marcarMeta(id, concluida) {
  try {
    const resposta = await chamarApi(`/api/metas/${id}/concluida`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ concluida }),
    });
    if (resposta.status === 200) return { estado: "ok", meta: await resposta.json() };
    if (resposta.status === 404) return { estado: "nao_encontrado" };
    return { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Apaga uma meta. Devolve "ok" (204), "nao_encontrado" (404) ou "falha".
export async function apagarMeta(id) {
  try {
    const resposta = await chamarApi(`/api/metas/${id}`, { method: "DELETE" });
    if (resposta.status === 204) return "ok";
    if (resposta.status === 404) return "nao_encontrado";
    return "falha";
  } catch {
    return "falha";
  }
}

// Copia as metas da semana passada para esta semana (sem corpo).
// Devolve "ok" (200, mesmo com 0 copiadas), "nada_para_repetir" (409) ou "falha".
export async function repetirMetas() {
  try {
    const resposta = await chamarApi("/api/metas/repetir", { method: "POST" });
    if (resposta.status === 200) return "ok";
    if (resposta.status === 409) return "nada_para_repetir";
    return "falha";
  } catch {
    return "falha";
  }
}

// ---- Tempo livre (usa chamarApi) ----

// Devolve { estado: "ok", dias } (dias = 7 números ou null se nunca salvou) ou { estado: "falha" }.
export async function lerTempoLivre() {
  try {
    const resposta = await chamarApi("/api/tempo-livre");
    if (resposta.status !== 200) return { estado: "falha" };
    const corpo = await resposta.json();
    return { estado: "ok", dias: Array.isArray(corpo.dias) ? corpo.dias : null };
  } catch {
    return { estado: "falha" };
  }
}

// Salva os 7 minutos (segunda a domingo).
// Devolve { estado: "ok", dias }, { estado: "fora_do_limite" } (422) ou { estado: "falha" }.
export async function salvarTempoLivre(dias) {
  try {
    const resposta = await chamarApi("/api/tempo-livre", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dias }),
    });
    if (resposta.status === 200) {
      const corpo = await resposta.json();
      return { estado: "ok", dias: corpo.dias };
    }
    if (resposta.status === 422) return { estado: "fora_do_limite" };
    return { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// ---- Registros de estudo (usam chamarApi) ----

// Registros de hoje e dos 6 dias anteriores, do mais novo para o mais antigo.
// Devolve { estado: "ok", lista } ou { estado: "falha" }.
export async function listarRegistros() {
  try {
    const resposta = await chamarApi("/api/registros");
    if (resposta.status !== 200) return { estado: "falha" };
    const lista = await resposta.json();
    return Array.isArray(lista) ? { estado: "ok", lista } : { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Cria um registro. dados: { materia_id, minutos, dia, concluir_meta_id? }.
// Devolve { estado: "ok", registro }, { estado: "erro", codigo } (tempo_fora ou dia_invalido) ou { estado: "falha" }.
export async function criarRegistro(dados) {
  try {
    const resposta = await chamarApi("/api/registros", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    if (resposta.status === 201) return { estado: "ok", registro: await resposta.json() };
    if (resposta.status === 422) {
      const corpo = await resposta.json();
      if (corpo.erro === "tempo_fora" || corpo.erro === "dia_invalido") return { estado: "erro", codigo: corpo.erro };
    }
    return { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Apaga um registro. Devolve "ok" (204), "nao_encontrado" (404) ou "falha".
export async function apagarRegistro(id) {
  try {
    const resposta = await chamarApi(`/api/registros/${id}`, { method: "DELETE" });
    if (resposta.status === 204) return "ok";
    if (resposta.status === 404) return "nao_encontrado";
    return "falha";
  } catch {
    return "falha";
  }
}

// Apaga a conta e todos os dados. A senha vai só no corpo do pedido.
// Devolve "ok" (204), "incorreta" (403), "muitas" (429) ou "falha".
export async function apagarConta(senha) {
  try {
    const resposta = await chamarApi("/api/conta/apagar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ senha }),
    });
    if (resposta.status === 204) return "ok";
    if (resposta.status === 403) return "incorreta";
    if (resposta.status === 429) return "muitas";
    return "falha";
  } catch {
    return "falha";
  }
}

// Progresso: metas da semana, sequência e registros dos últimos 7 dias.
// Devolve { estado: "ok", dados: { metas, sequencia, registros } } ou { estado: "falha" }.
export async function lerProgresso() {
  try {
    const resposta = await chamarApi("/api/progresso");
    if (resposta.status !== 200) return { estado: "falha" };
    const dados = await resposta.json();
    const certo = Array.isArray(dados.metas) && Array.isArray(dados.registros) && typeof dados.sequencia === "number";
    return certo ? { estado: "ok", dados } : { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}

// Plano de hoje: nome, estado, tempo livre, blocos, tarefas e sequência.
// Devolve { estado: "ok", dados } ou { estado: "falha" }.
export async function lerHoje() {
  try {
    const resposta = await chamarApi("/api/hoje");
    if (resposta.status !== 200) return { estado: "falha" };
    const dados = await resposta.json();
    const certo = typeof dados.estado === "string" && Array.isArray(dados.blocos) && Array.isArray(dados.tarefas) && typeof dados.sequencia === "number";
    return certo ? { estado: "ok", dados } : { estado: "falha" };
  } catch {
    return { estado: "falha" };
  }
}
