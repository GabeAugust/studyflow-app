import { useEffect, useState } from "react";
import Inicio from "./paginas/Inicio.jsx";
import Privacidade from "./paginas/Privacidade.jsx";
import CriarConta from "./paginas/CriarConta.jsx";
import Hoje from "./paginas/Hoje.jsx";
import AreaApp from "./componentes/AreaApp.jsx";
import Materias from "./paginas/Materias.jsx";
import Metas from "./paginas/Metas.jsx";
import Progresso from "./paginas/Progresso.jsx";
import Configuracoes from "./paginas/Configuracoes.jsx";
import Entrar from "./paginas/Entrar.jsx";
import NaoEncontrada from "./paginas/NaoEncontrada.jsx";

const TITULO_INICIAL = "StudyFlow: seus estudos de TI organizados";

// Telas do app: título da aba (briefing) e o que aparece dentro do menu.
// As telas ainda não feitas mostram só o título.
const TELAS_DO_APP = {
  "/hoje": { titulo: "Hoje no StudyFlow", render: (nome) => <Hoje nome={nome} /> },
  "/metas": { titulo: "Metas da semana", render: () => <Metas /> },
  "/materias": { titulo: "Suas matérias e cursos", render: () => <Materias /> },
  "/progresso": { titulo: "Seu progresso", render: () => <Progresso /> },
  "/configuracoes": { titulo: "Configurações", render: () => <Configuracoes /> },
};

// Escolhe a página pelo endereço, sem biblioteca de rotas.
// Aceita "/" no fim. Qualquer caminho desconhecido abre "Página não encontrada."
export default function App() {
  const [caminho, setCaminho] = useState(window.location.pathname);

  // Botão voltar/avançar e os links internos (ver navegacao.jsx) disparam "popstate"
  useEffect(() => {
    const atualizar = () => setCaminho(window.location.pathname);
    window.addEventListener("popstate", atualizar);
    return () => window.removeEventListener("popstate", atualizar);
  }, []);

  // "/privacidade/" vira "/privacidade"
  const rota = caminho.length > 1 ? caminho.replace(/\/+$/, "") : caminho;

  let pagina;
  let titulo = TITULO_INICIAL;
  if (rota === "/") {
    pagina = <Inicio />;
  } else if (rota === "/privacidade") {
    pagina = <Privacidade />;
    titulo = "Privacidade no StudyFlow";
  } else if (rota === "/criar-conta") {
    pagina = <CriarConta />;
    titulo = "Criar conta";
  } else if (TELAS_DO_APP[rota]) {
    // Todas as telas do app passam por AreaApp (sessão + menu)
    const tela = TELAS_DO_APP[rota];
    titulo = tela.titulo;
    pagina = <AreaApp rota={rota} render={tela.render} />;
  } else if (rota === "/entrar") {
    pagina = <Entrar />;
    titulo = "Entrar";
  } else {
    pagina = <NaoEncontrada />;
    titulo = "Página não encontrada | StudyFlow";
  }

  // O título da aba muda conforme a página
  useEffect(() => {
    document.title = titulo;
  }, [titulo]);

  return pagina;
}
