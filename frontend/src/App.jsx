import { useEffect } from "react";
import Inicio from "./paginas/Inicio.jsx";
import Painel from "./paginas/Painel.jsx";

// Escolhe a página pelo endereço, sem biblioteca de rotas.
// /painel e /painel/ abrem o painel; qualquer outro endereço abre a inicial.
export default function App() {
  const ehPainel = /^\/painel\/?$/.test(window.location.pathname);

  // O título da aba muda conforme a página
  useEffect(() => {
    document.title = ehPainel
      ? "Painel da lista de espera"
      : "StudyFlow: seus estudos de TI organizados";
  }, [ehPainel]);

  return ehPainel ? <Painel /> : <Inicio />;
}
