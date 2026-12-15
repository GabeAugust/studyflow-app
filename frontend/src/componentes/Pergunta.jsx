import { useState } from "react";
import { enviarResposta } from "../api.js";

// Opções: valor que a API guarda + texto da tela (do briefing)
const OPCOES = [
  { valor: "faculdade", texto: "Faculdade" },
  { valor: "curso_tecnico", texto: "Curso técnico" },
  { valor: "bootcamp", texto: "Bootcamp" },
  { valor: "conta_propria", texto: "Por conta própria" },
];

// Pergunta opcional, mostrada depois da inscrição salva.
// A chave só fica na memória da página (nada no navegador).
export default function Pergunta({ chave }) {
  const [escolha, setEscolha] = useState(""); // valor da opção marcada
  const [enviando, setEnviando] = useState(false);
  const [estado, setEstado] = useState("aberta"); // "aberta", "salva" ou "pulada"
  const [erro, setErro] = useState(false);

  async function enviar() {
    if (escolha === "" || enviando) return; // sem escolha, não chama a API
    setEnviando(true);
    setErro(false);
    const ok = await enviarResposta(chave, escolha);
    if (ok) setEstado("salva");
    else setErro(true); // a escolha fica marcada para tentar de novo
    setEnviando(false);
  }

  // Pulou: some a pergunta, sem chamar a API
  if (estado === "pulada") return null;

  // Agradecimento (aria-live para o leitor de tela avisar)
  if (estado === "salva") {
    return (
      <p className="mensagem sucesso" aria-live="polite">Obrigado! Sua resposta foi salva.</p>
    );
  }

  return (
    <section className="pergunta">
      <fieldset onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /* Enter não envia a inscrição */>
        <legend>O que você estuda?</legend>
        <p>A resposta é opcional e ajuda a planejar o app.</p>
        {OPCOES.map((o) => (
          <label key={o.valor} className="opcao">
            <input
              type="radio"
              name="estuda"
              value={o.valor}
              checked={escolha === o.valor}
              onChange={() => setEscolha(o.valor)}
            />
            {o.texto}
          </label>
        ))}
      </fieldset>
      <button type="button" onClick={enviar} aria-disabled={escolha === "" || enviando}>
        Enviar resposta
      </button>
      <button type="button" className="secundario" onClick={() => setEstado("pulada")}>Pular</button>
      <p className="mensagem erro" aria-live="polite">
        {erro ? "Não foi possível salvar sua resposta. Tente de novo." : ""}
      </p>
    </section>
  );
}
