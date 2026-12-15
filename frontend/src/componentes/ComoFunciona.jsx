import { Link } from "../navegacao.jsx";

// Textos do briefing (6.1)
const PASSOS = [
  "Cadastre suas matérias, cursos e projetos.",
  "Defina metas para a semana e diga quanto tempo você tem.",
  "Abra o app e veja o que estudar hoje.",
];

export default function ComoFunciona() {
  return (
    <main className="container passos">
      <h2>Como funciona</h2>
      <ol>
        {PASSOS.map((texto, i) => (
          <li key={texto} className="cartao-beneficio">
            <span className="numero-passo">{i + 1}</span>
            <p>{texto}</p>
          </li>
        ))}
      </ol>
      <div className="chamada-final">
        <p>Comece hoje. Leva menos de um minuto.</p>
        <Link className="botao" href="/criar-conta">Criar conta</Link>
      </div>
    </main>
  );
}
