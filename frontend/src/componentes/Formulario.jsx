import { useEffect, useState } from "react";
import { conviteExiste, inscrever } from "../api.js";
import Convite from "./Convite.jsx";
import Pergunta from "./Pergunta.jsx";
import { comEntrada } from "../entrada.js";

// Texto de cada resultado (do briefing)
const MENSAGENS = {
  sucesso: "Pronto, você está na lista! Vamos avisar por e-mail quando o StudyFlow chegar.",
  invalido: "Confira o e-mail. O formato certo é voce@exemplo.com.",
  repetido: "Este e-mail já está na lista. Agora é só esperar!",
  falha: "Não foi possível fazer sua inscrição. Tente de novo em instantes.",
};

// Código de convite: 16 caracteres de 0-9 e a-f
const CODIGO_VALIDO = /^[0-9a-f]{16}$/;

export default function Formulario({ entrada = {} }) {
  const [email, setEmail] = useState(""); // o que a pessoa digitou
  const [resultado, setResultado] = useState(null); // null ou uma chave de MENSAGENS
  // Código público e chave do convite (só após o sucesso). Ficam só na memória da página.
  const [codigo, setCodigo] = useState(null);
  const [chave, setChave] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [conviteReal, setConviteReal] = useState(false); // a API confirmou que o convite existe

  // Com um código no formato certo, pergunta à API (uma vez) se ele existe.
  // Enquanto confere, ou se algo falhar, não há aviso e o formulário segue normal.
  useEffect(() => {
    if (!CODIGO_VALIDO.test(entrada.convite || "")) return;
    let ativo = true;
    conviteExiste(entrada.convite).then((existe) => {
      if (ativo) setConviteReal(existe);
    });
    return () => { ativo = false; };
  }, [entrada.convite]);

  async function aoEnviar(evento) {
    evento.preventDefault(); // não recarrega a página
    const limpo = email.trim();

    // Campo vazio: erro sem chamar a API
    if (limpo === "") {
      setResultado("invalido");
      return;
    }

    setEnviando(true);
    setCodigo(null);
    setChave(null); // some o bloco antigo, para não ficar com a mensagem errada
    const r = await inscrever(limpo, entrada);
    setResultado(r.resultado);
    if (r.resultado === "sucesso") {
      setCodigo(r.codigo);
      setChave(r.chave);
    }
    if (r.resultado === "sucesso") setEmail(""); // limpa o campo só no sucesso
    setEnviando(false); // volta ao normal em todos os casos
  }

  return (
    <form className="form" onSubmit={aoEnviar} noValidate>
      {conviteReal && (
        <p className="convite-aviso">Você recebeu um convite para o StudyFlow.</p>
      )}
      <label htmlFor="email">Seu e-mail</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit" disabled={enviando}>
        {enviando ? "Enviando..." : "Quero entrar na lista"}
      </button>
      <p className="aviso">Usaremos seu e-mail só para avisar sobre o lançamento.</p>
      <p className="aviso">
        <a className="link-discreto" href={comEntrada("/privacidade")}>Privacidade</a>
      </p>
      <p
        className={"mensagem " + (resultado === "sucesso" ? "sucesso" : "erro")}
        aria-live="polite"
      >
        {resultado ? MENSAGENS[resultado] : ""}
      </p>
      {/* key: uma inscrição nova mostra a pergunta de novo */}
      {resultado === "sucesso" && chave && <Pergunta key={chave} chave={chave} />}
      {resultado === "sucesso" && codigo && <Convite codigo={codigo} chave={chave} />}
    </form>
  );
}
