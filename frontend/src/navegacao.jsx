// Navegação sem biblioteca: troca o endereço com history.pushState e avisa o App.

// Vai para um caminho sem recarregar a página.
// substituir: true troca a entrada atual do histórico (para o voltar não cair na página que redirecionou).
export function ir(caminho, substituir = false) {
  if (substituir) window.history.replaceState(null, "", caminho);
  else window.history.pushState(null, "", caminho);
  window.dispatchEvent(new PopStateEvent("popstate")); // o App escuta este evento
  window.scrollTo(0, 0);
}

// Aviso "Sua sessão terminou" guardado só na memória da página (nada no navegador).
let sessaoTerminou = false;

// Telas do app chamam isto quando a API responde 401: vai para /entrar com o aviso.
export function irParaEntrarSemSessao() {
  sessaoTerminou = true;
  ir("/entrar", true);
}

// A tela de entrar lê o aviso ao abrir e depois o apaga.
export function lerAvisoSessao() {
  return sessaoTerminou;
}
export function limparAvisoSessao() {
  sessaoTerminou = false;
}

// Aviso "Sua conta e seus dados foram apagados." também só na memória da página.
let contaApagada = false;

// Depois de apagar a conta: vai para a página inicial com o aviso.
export function irParaInicioContaApagada() {
  contaApagada = true;
  ir("/", true);
}
export function lerAvisoContaApagada() {
  return contaApagada;
}
export function limparAvisoContaApagada() {
  contaApagada = false;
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
