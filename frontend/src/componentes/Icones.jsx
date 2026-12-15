// Três ícones desenhados aqui mesmo, no mesmo estilo:
// 24x24, traço de 2 px, pontas redondas, cor do texto atual (currentColor).
// Só decoram: aria-hidden esconde dos leitores de tela.
const desenhos = {
  // Camadas: tudo em um só lugar
  camadas: (
    <>
      <path d="M12 3 3 8l9 5 9-5-9-5Z" />
      <path d="m3 13 9 5 9-5" />
      <path d="m3 17.5 9 4.5 9-4.5" />
    </>
  ),
  // Alvo: o próximo passo
  alvo: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  // Gráfico subindo: progresso
  grafico: (
    <>
      <path d="M3 3v18h18" />
      <path d="m7 15 4-4 3 3 6-7" />
      <path d="M16 7h4v4" />
    </>
  ),
};

export default function Icone({ nome }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {desenhos[nome]}
    </svg>
  );
}
