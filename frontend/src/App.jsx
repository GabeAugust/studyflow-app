import { useEffect } from "react";
import Inicio from "./paginas/Inicio.jsx";
import Painel from "./paginas/Painel.jsx";
import Privacidade from "./paginas/Privacidade.jsx";
import Convites from "./paginas/Convites.jsx";

// Escolhe a página pelo endereço, sem biblioteca de rotas.
// /painel, /privacidade e /convites abrem a página própria (com ou sem "/" no fim); o resto abre a inicial.
export default function App() {
  const ehPainel = /^\/painel\/?$/.test(window.location.pathname);
  const ehPrivacidade = /^\/privacidade\/?$/.test(window.location.pathname);
  const ehConvites = /^\/convites\/?$/.test(window.location.pathname);

  // O título da aba muda conforme a página
  useEffect(() => {
    if (ehPainel) document.title = "Painel da lista de espera";
    else if (ehConvites) document.title = "Seus convites";
    else if (ehPrivacidade) document.title = "Privacidade no StudyFlow";
    else document.title = "StudyFlow: seus estudos de TI organizados";

    // Painel e convites não devem aparecer em buscas
    let meta = document.querySelector('meta[name="robots"]');
    if (ehPainel || ehConvites) {
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "robots";
        document.head.appendChild(meta);
      }
      meta.content = "noindex";
    } else if (meta) {
      meta.remove();
    }
  }, [ehPainel, ehPrivacidade, ehConvites]);

  if (ehPainel) return <Painel />;
  if (ehConvites) return <Convites />;
  if (ehPrivacidade) return <Privacidade />;
  return <Inicio />;
}
