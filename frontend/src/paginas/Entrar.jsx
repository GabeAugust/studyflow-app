import { useEffect, useRef, useState } from "react";
import Rodape from "../componentes/Rodape.jsx";
import { Link, ir, lerAvisoSessao, limparAvisoSessao } from "../navegacao.jsx";
import { entrar, lerConta } from "../api.js";

// Textos do briefing 6.3
const ERROS = {
  incorretos: "E-mail ou senha incorretos.",
  muitas: "Muitas tentativas. Espere alguns minutos e tente de novo.",
  falha: "Não foi possível entrar. Tente de novo em instantes.",
};

export default function Entrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null); // null ou chave de ERROS
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  // Aviso de quem chegou de uma tela do app por causa de um 401 (só na memória da página)
  const [sessaoTerminou] = useState(lerAvisoSessao);

  useEffect(() => {
    limparAvisoSessao(); // o aviso aparece uma vez só
    // Quem já tem sessão vai direto para /hoje
    let ativo = true;
    lerConta().then((r) => {
      if (ativo && r.estado === "ok") ir("/hoje", true);
    });
    return () => { ativo = false; };
  }, []);

  async function aoEnviar(evento) {
    evento.preventDefault();
    if (jaEnviando.current) return; // não envia duas vezes
    jaEnviando.current = true;
    setEnviando(true);
    setErro(null);
    const r = await entrar(email, senha);
    if (r === "ok") {
      ir("/hoje");
      return;
    }
    setErro(r);
    jaEnviando.current = false;
    setEnviando(false);
  }

  return (
    <>
      <main className="container conta">
        <h1>Entrar</h1>
        {sessaoTerminou && <p className="mensagem" role="status">Sua sessão terminou. Entre de novo.</p>}
        <form className="form" onSubmit={aoEnviar} noValidate aria-describedby={erro ? "erro-entrar" : undefined}>
          <label htmlFor="email">Seu e-mail</label>
          <input
            id="email" type="email" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="senha">Sua senha</label>
          <input
            id="senha" type="password" autoComplete="current-password" maxLength={128}
            value={senha} onChange={(e) => setSenha(e.target.value)}
          />

          <button type="submit" disabled={enviando}>
            {enviando ? "Entrando..." : "Entrar"}
          </button>
          {erro && <p id="erro-entrar" className="mensagem erro" role="alert">{ERROS[erro]}</p>}
        </form>

        <p className="texto-conta">
          <Link href="/criar-conta">Ainda não tem conta? Criar conta</Link>
        </p>
        <p className="texto-conta">
          Esqueceu a senha? Por enquanto, não é possível recuperar. Crie uma conta nova com outro e-mail.
        </p>
      </main>
      <Rodape />
    </>
  );
}
