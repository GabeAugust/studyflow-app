import { useEffect, useRef, useState } from "react";
import Rodape from "../componentes/Rodape.jsx";
import { Link, ir } from "../navegacao.jsx";
import { criarConta, lerConta } from "../api.js";

// Textos do briefing 6.2
const ERROS = {
  nome_vazio: "Digite como podemos te chamar.",
  email_invalido: "Confira o e-mail. O formato certo é voce@exemplo.com.",
  senha_curta: "A senha precisa ter pelo menos 10 caracteres.",
  email_repetido: "Já existe uma conta com este e-mail. Entre com sua senha.",
};
const FALHA = "Não foi possível criar sua conta. Tente de novo em instantes.";

// Cada erro da API vai para o campo certo
const CAMPO_DO_ERRO = {
  nome_vazio: "nome",
  email_invalido: "email",
  email_repetido: "email",
  senha_curta: "senha",
};

export default function CriarConta() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null); // { campo: "nome" | "email" | "senha" | "geral", texto }
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const campos = { nome: useRef(null), email: useRef(null), senha: useRef(null) };

  // Quem já tem sessão vai direto para /hoje
  useEffect(() => {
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
    const r = await criarConta(nome, email, senha);
    if (r.estado === "ok") {
      ir("/hoje");
      return;
    }
    if (r.estado === "erro") {
      const campo = CAMPO_DO_ERRO[r.codigo];
      setErro({ campo, texto: ERROS[r.codigo] });
      campos[campo].current.focus(); // leva o foco ao campo com erro
    } else {
      setErro({ campo: "geral", texto: FALHA });
    }
    jaEnviando.current = false;
    setEnviando(false);
  }

  // Mostra o erro abaixo do campo, ligado a ele por aria-describedby
  function erroDe(campo) {
    if (!erro || erro.campo !== campo) return null;
    return <p id={"erro-" + campo} className="mensagem erro" role="alert">{erro.texto}</p>;
  }
  const invalido = (campo) => !!erro && erro.campo === campo;
  const ligado = (campo, extra = "") =>
    [extra, invalido(campo) ? "erro-" + campo : ""].filter(Boolean).join(" ") || undefined;

  return (
    <>
      <main className="container conta">
        <h1>Criar conta</h1>
        <form className="form" onSubmit={aoEnviar} noValidate>
          <label htmlFor="nome">Como podemos te chamar?</label>
          <input
            id="nome" type="text" autoComplete="given-name" maxLength={60}
            ref={campos.nome} value={nome} onChange={(e) => setNome(e.target.value)}
            aria-invalid={invalido("nome")} aria-describedby={ligado("nome")}
          />
          {erroDe("nome")}

          <label htmlFor="email">Seu e-mail</label>
          <input
            id="email" type="email" autoComplete="email" placeholder="voce@exemplo.com"
            ref={campos.email} value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={invalido("email")} aria-describedby={ligado("email")}
          />
          {erroDe("email")}

          <label htmlFor="senha">Crie uma senha</label>
          <input
            id="senha" type="password" autoComplete="new-password" maxLength={128}
            ref={campos.senha} value={senha} onChange={(e) => setSenha(e.target.value)}
            aria-invalid={invalido("senha")} aria-describedby={ligado("senha", "dica-senha")}
          />
          <p id="dica-senha" className="dica">Use pelo menos 10 caracteres.</p>
          {erroDe("senha")}

          <button type="submit" disabled={enviando}>
            {enviando ? "Criando conta..." : "Criar conta"}
          </button>
          {erroDe("geral")}
        </form>

        <p className="texto-conta">
          <Link href="/entrar">Já tem conta? Entrar</Link>
        </p>
        <p className="texto-conta">
          Ao criar a conta, você concorda com a nossa página de <Link href="/privacidade">Privacidade</Link>.
        </p>
      </main>
      <Rodape />
    </>
  );
}
