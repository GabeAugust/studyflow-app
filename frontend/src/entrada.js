// Dados que vêm no endereço: "origem" e "convite". Nada é guardado no navegador.

// Lê os dois do endereço atual. Só devolve os que existem.
export function lerEntrada() {
  const params = new URLSearchParams(window.location.search);
  const entrada = {};
  if (params.get("origem")) entrada.origem = params.get("origem");
  if (params.get("convite")) entrada.convite = params.get("convite");
  return entrada;
}

// Monta um caminho levando junto origem e convite (ex.: "/privacidade?origem=linkedin").
export function comEntrada(caminho) {
  const texto = new URLSearchParams(lerEntrada()).toString();
  return texto ? `${caminho}?${texto}` : caminho;
}
