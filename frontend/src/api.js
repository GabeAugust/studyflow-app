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
    return { estado: "ok", nome: dados.nome };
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
