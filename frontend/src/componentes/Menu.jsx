import { Link, ir } from "../navegacao.jsx";
import { sairDaConta } from "../api.js";

// Itens e textos do briefing 6.4
const ITENS = [
  { texto: "Hoje", caminho: "/hoje" },
  { texto: "Metas", caminho: "/metas" },
  { texto: "Matérias", caminho: "/materias" },
  { texto: "Progresso", caminho: "/progresso" },
  { texto: "Configurações", caminho: "/configuracoes" },
];

// Menu do app. rota: o caminho da tela atual (ganha aria-current="page").
export default function Menu({ rota }) {
  async function sair() {
    await sairDaConta();
    ir("/", true); // "voltar" não mostra dados: a tela do app confere a sessão de novo
  }

  return (
    <nav className="menu-app" aria-label="Menu do app">
      <ul>
        {ITENS.map((item) => (
          <li key={item.caminho}>
            <Link href={item.caminho} aria-current={rota === item.caminho ? "page" : undefined}>
              {item.texto}
            </Link>
          </li>
        ))}
        <li>
          <button type="button" onClick={sair}>Sair</button>
        </li>
      </ul>
    </nav>
  );
}
