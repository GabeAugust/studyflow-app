// Navegação sem biblioteca: troca o endereço com history.pushState e avisa o App.

// Vai para um caminho sem recarregar a página.
// substituir: true troca a entrada atual do histórico (para o voltar não cair na página que redirecionou).
export function ir(caminho, substituir = false) {
  if (substituir) window.history.replaceState(null, "", caminho);
  else window.history.pushState(null, "", caminho);
  window.dispatchEvent(new PopStateEvent("popstate")); // o App escuta este evento
  window.scrollTo(0, 0);
}

// Link interno. Com Ctrl, Cmd, Shift ou botão do meio, o navegador abre como sempre.
export function Link({ href, onClick, ...resto }) {
  function clicar(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    ir(href);
  }
  return <a href={href} onClick={clicar} {...resto} />;
}
