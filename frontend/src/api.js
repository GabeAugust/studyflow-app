// Chamadas à API. Endereço relativo: o Vite (ou o site publicado) repassa /api.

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
