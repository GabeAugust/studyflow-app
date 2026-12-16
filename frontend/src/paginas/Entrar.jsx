import { useEffect, useRef, useState } from "react";
import TelaAcesso from "../componentes/TelaAcesso.jsx";
import { Button } from "@/componentes/ui/button";
import { Input } from "@/componentes/ui/input";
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
    <TelaAcesso titulo="Entrar">
      {sessaoTerminou && <p className="mensagem mb-4" role="status">Sua sessão terminou. Entre de novo.</p>}
      <form className="flex flex-col" onSubmit={aoEnviar} noValidate aria-describedby={erro ? "erro-entrar" : undefined}>
        <label htmlFor="email" className="mb-1.5 font-semibold">Seu e-mail</label>
        <Input
          id="email" type="email" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="senha" className="mb-1.5 mt-4 font-semibold">Sua senha</label>
        <Input
          id="senha" type="password" autoComplete="current-password" maxLength={128}
          value={senha} onChange={(e) => setSenha(e.target.value)}
        />

        <Button type="submit" className="mt-5 w-full" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </Button>
        {erro && <p id="erro-entrar" className="mensagem erro" role="alert">{ERROS[erro]}</p>}
      </form>

      <p className="mb-0 mt-4 text-center text-sm text-secundario">
        <Link className="text-link" href="/criar-conta">Ainda não tem conta? Criar conta</Link>
      </p>
      <p className="mb-0 mt-4 text-center text-sm text-secundario">
        Esqueceu a senha? Por enquanto, não é possível recuperar. Crie uma conta nova com outro e-mail.
      </p>
    </TelaAcesso>
  );
}
