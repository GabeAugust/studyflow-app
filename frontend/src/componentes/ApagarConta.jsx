import { useEffect, useRef, useState } from "react";
import { apagarConta } from "../api.js";
import { irParaInicioContaApagada } from "../navegacao.jsx";

// Textos do briefing 6.12 e 6.3
const ERRO_SENHA = "Senha incorreta.";
const ERRO_MUITAS = "Muitas tentativas. Espere alguns minutos e tente de novo.";
const ERRO_FALHA = "Não foi possível apagar sua conta. Tente de novo em instantes.";

// Botão "Apagar minha conta" que abre a confirmação com senha.
export default function ApagarConta() {
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const botaoAbrir = useRef(null);
  const botaoCancelar = useRef(null);
  const campoSenha = useRef(null);

  // Ao abrir, o foco vai para "Cancelar" (o lado seguro)
  useEffect(() => {
    if (aberto && botaoCancelar.current) botaoCancelar.current.focus();
  }, [aberto]);

  function fechar() {
    setAberto(false);
    setSenha("");
    setErro("");
    setTimeout(() => botaoAbrir.current && botaoAbrir.current.focus(), 0);
  }

  async function apagar(evento) {
    evento.preventDefault();
    if (jaEnviando.current) return; // não envia duas vezes
    if (senha === "") {
      // Senha vazia: nem chama a API
      setErro(ERRO_SENHA);
      campoSenha.current.focus();
      return;
    }
    jaEnviando.current = true;
    setEnviando(true);
    setErro("");
    const r = await apagarConta(senha);
    if (r === "ok") {
      irParaInicioContaApagada(); // a página inicial mostra o aviso
      return;
    }
    jaEnviando.current = false;
    setEnviando(false);
    setSenha("");
    setErro(r === "incorreta" ? ERRO_SENHA : r === "muitas" ? ERRO_MUITAS : ERRO_FALHA);
    campoSenha.current.focus();
  }

  if (!aberto) {
    return (
      <button type="button" className="secundario" ref={botaoAbrir} onClick={() => setAberto(true)}>
        Apagar minha conta
      </button>
    );
  }

  return (
    <section className="apagar-conta" aria-labelledby="titulo-apagar-conta"
      onKeyDown={(e) => { if (e.key === "Escape" && !enviando) fechar(); }}>
      <h2 id="titulo-apagar-conta">Apagar minha conta</h2>
      <p>Isto apaga sua conta, suas matérias, metas, tempo livre e registros de estudo. Não dá para desfazer.</p>
      <form className="form" onSubmit={apagar} noValidate>
        <label htmlFor="apagar-senha">Digite sua senha para confirmar</label>
        <input
          id="apagar-senha" type="password" autoComplete="current-password" ref={campoSenha}
          value={senha} onChange={(e) => setSenha(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "erro-apagar-conta" : undefined}
        />
        {erro && <p id="erro-apagar-conta" className="mensagem erro" role="alert">{erro}</p>}
        <button type="submit" disabled={enviando}>Apagar minha conta</button>
        <button type="button" className="secundario" ref={botaoCancelar} onClick={fechar} disabled={enviando}>Cancelar</button>
      </form>
    </section>
  );
}
