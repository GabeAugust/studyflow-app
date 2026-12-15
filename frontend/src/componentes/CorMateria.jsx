// As 6 cores das matérias (briefing 7). A cor só aparece na bolinha, nunca no texto.
export const CORES = [
  { id: "indigo", nome: "Índigo", hex: "#4F46E5" },
  { id: "verde", nome: "Verde", hex: "#10B981" },
  { id: "ambar", nome: "Âmbar", hex: "#F59E0B" },
  { id: "rosa", nome: "Rosa", hex: "#EC4899" },
  { id: "azul", nome: "Azul", hex: "#0EA5E9" },
  { id: "laranja", nome: "Laranja", hex: "#F97316" },
];

// Bolinha colorida + o nome da cor só para leitor de tela
export default function CorMateria({ cor }) {
  const dados = CORES.find((c) => c.id === cor) || CORES[0];
  return (
    <>
      <span className="bolinha-cor" style={{ background: dados.hex }} aria-hidden="true" />
      <span className="so-leitor">{dados.nome}</span>
    </>
  );
}
