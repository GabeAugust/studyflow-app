// Chamadas à API. Endereço relativo: o Vite (ou o site publicado) repassa /api.

// Envia o e-mail. Devolve { resultado, codigo }.
// resultado: "sucesso", "invalido", "repetido" ou "falha".
// codigo e chave: só no sucesso. A chave é particular: quem chama deve guardá-la só na memória da página.
// "entrada" pode ter "origem" e "convite" (só os que existirem no endereço).
export async function inscrever(email, entrada = {}) {
  try {
    const resposta = await fetch("/api/inscritos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, ...entrada }),
    });
    if (resposta.status === 201) {
      const dados = await resposta.json().catch(() => ({}));
      return {
        resultado: "sucesso",
        codigo: typeof dados.codigo === "string" ? dados.codigo : null,
        chave: typeof dados.chave === "string" ? dados.chave : null,
      };
    }
    if (resposta.status === 422) return { resultado: "invalido", codigo: null };
    if (resposta.status === 409) return { resultado: "repetido", codigo: null };
    return { resultado: "falha", codigo: null };
  } catch {
    return { resultado: "falha", codigo: null }; // sem conexão
  }
}

// Lê o painel (o cookie da sessão vai sozinho, na mesma origem).
// Devolve {estado:"ok", total}, {estado:"sem_acesso"}, {estado:"acesso_terminou"} ou {estado:"falha"}.
export async function lerPainel() {
  try {
    const resposta = await fetch("/api/painel");
    if (resposta.status === 401) {
      const dados = await resposta.json();
      return { estado: dados.erro === "acesso_terminou" ? "acesso_terminou" : "sem_acesso" };
    }
    if (resposta.status !== 200) return { estado: "falha" }; // 503 ou outro status
    const dados = await resposta.json();
    if (!Number.isInteger(dados.total)) return { estado: "falha" };
    // por_dia: lista de {dia: "AAAA-MM-DD", total: n}. Qualquer outra forma é falha.
    const dias = dados.por_dia;
    const diaValido = (d) =>
      d !== null && typeof d === "object" && /^\d{4}-\d{2}-\d{2}$/.test(d.dia) && Number.isInteger(d.total) && d.total >= 0;
    if (!Array.isArray(dias) || !dias.every(diaValido)) return { estado: "falha" };
    // origens: objeto com as 4 chaves, cada uma um inteiro >= 0. Senão, falha.
    const origens = dados.origens;
    const ok = origens !== null && typeof origens === "object" &&
      ["linkedin", "instagram", "indicacao", "direto"].every((k) => Number.isInteger(origens[k]) && origens[k] >= 0);
    if (!ok) return { estado: "falha" };
    // indicacoes: objeto com inscritos e pessoas, inteiros >= 0. Senão, falha.
    const ind = dados.indicacoes;
    const indOk = ind !== null && typeof ind === "object" &&
      ["inscritos", "pessoas"].every((k) => Number.isInteger(ind[k]) && ind[k] >= 0);
    if (!indOk) return { estado: "falha" };
    // estudos: objeto com as 5 chaves, cada uma um inteiro >= 0. Senão, falha.
    const est = dados.estudos;
    const estOk = est !== null && typeof est === "object" &&
      ["faculdade", "curso_tecnico", "bootcamp", "conta_propria", "sem_resposta"].every((k) => Number.isInteger(est[k]) && est[k] >= 0);
    if (!estOk) return { estado: "falha" };
    return { estado: "ok", total: dados.total, dias, origens, indicacoes: { inscritos: ind.inscritos, pessoas: ind.pessoas }, estudos: est };
  } catch {
    return { estado: "falha" }; // sem conexão ou resposta que não é JSON
  }
}

// Entra no painel. A senha vai só no corpo do pedido.
// Devolve "ok" (204), "incorreta" (401), "muitas" (429) ou "falha" (503, outro status, sem conexão).
export async function entrarNoPainel(senha) {
  try {
    const resposta = await fetch("/api/painel/entrar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ senha }),
    });
    if (resposta.status === 204) return "ok";
    if (resposta.status === 401) return "incorreta";
    if (resposta.status === 429) return "muitas";
    return "falha";
  } catch {
    return "falha";
  }
}

// Sai do painel (a API apaga a sessão e o cookie). O resultado não muda a tela.
export async function sairDoPainel() {
  try {
    await fetch("/api/painel/sair", { method: "POST" });
  } catch {
    // sem conexão: a tela volta para a senha do mesmo jeito
  }
}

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

// Consulta os convites de uma chave. A chave vai no corpo, nunca no endereço.
// Devolve { estado: "ok", codigo, total }, { estado: "nao_encontrado" } ou { estado: "falha" }.
export async function consultarConvites(chave) {
  try {
    const resposta = await fetch("/api/convites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chave }),
    });
    if (resposta.status === 404) return { estado: "nao_encontrado" };
    if (resposta.status !== 200) return { estado: "falha" }; // 503 ou outro status
    const dados = await resposta.json();
    if (typeof dados.codigo !== "string" || !Number.isInteger(dados.total)) return { estado: "falha" };
    return { estado: "ok", codigo: dados.codigo, total: dados.total };
  } catch {
    return { estado: "falha" }; // sem conexão ou resposta que não é JSON
  }
}

// Confere se o código de convite existe. O código vai no corpo do pedido.
// Devolve true só quando a API responde 200 com {"existe": true}.
// Qualquer outra coisa (false, 503, outro status, sem conexão) vira false, sem erro na tela.
export async function conviteExiste(codigo) {
  try {
    const resposta = await fetch("/api/convite-existe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo }),
    });
    if (resposta.status !== 200) return false;
    const dados = await resposta.json();
    return dados.existe === true;
  } catch {
    return false;
  }
}

// Envia a resposta da pergunta opcional. A chave do convite vai no corpo do pedido.
// Devolve true só quando a API responde 200. Qualquer outra coisa (404, 422, 503,
// outro status ou sem conexão) vira false.
export async function enviarResposta(chave, resposta) {
  try {
    const r = await fetch("/api/resposta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chave, resposta }),
    });
    return r.status === 200;
  } catch {
    return false;
  }
}
