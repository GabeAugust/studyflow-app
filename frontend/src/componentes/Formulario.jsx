import { useState } from "react";
import { inscrever } from "../api.js";
import Convite from "./Convite.jsx";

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
  const [codigo, setCodigo] = useState(null); // código público do convite (só após o sucesso)
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(evento) {
    evento.preventDefault(); // não recarrega a página
    const limpo = email.trim();

    // Campo vazio: erro sem chamar a API
    if (limpo === "") {
      setResultado("invalido");
      return;
    }

    setEnviando(true);
    setCodigo(null); // some o bloco antigo, para não ficar com a mensagem errada
    const r = await inscrever(limpo, entrada);
    setResultado(r.resultado);
    if (r.resultado === "sucesso") setCodigo(r.codigo);
    if (r.resultado === "sucesso") setEmail(""); // limpa o campo só no sucesso
    setEnviando(false); // volta ao normal em todos os casos
  }

  return (
    <form className="form" onSubmit={aoEnviar} noValidate>
      {CODIGO_VALIDO.test(entrada.convite || "") && (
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
      <p
        className={"mensagem " + (resultado === "sucesso" ? "sucesso" : "erro")}
        aria-live="polite"
      >
        {resultado ? MENSAGENS[resultado] : ""}
      </p>
      {resultado === "sucesso" && codigo && <Convite codigo={codigo} />}
    </form>
  );
}
