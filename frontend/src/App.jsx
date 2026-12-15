import { useEffect, useState } from "react";
import Inicio from "./paginas/Inicio.jsx";
import Privacidade from "./paginas/Privacidade.jsx";
import CriarConta from "./paginas/CriarConta.jsx";
import Hoje from "./paginas/Hoje.jsx";
import Simples from "./paginas/Simples.jsx";
import NaoEncontrada from "./paginas/NaoEncontrada.jsx";

const TITULO_INICIAL = "StudyFlow: seus estudos de TI organizados";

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
  } else if (rota === "/hoje") {
    pagina = <Hoje />;
    titulo = "Hoje no StudyFlow";
  } else if (rota === "/entrar") {
    pagina = <Simples titulo="Entrar" />;
    titulo = "Entrar | StudyFlow";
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
