import { useState } from "react";

// Bloco do convite: mostra o link próprio e o botão de copiar.
// O link usa o endereço atual do site + o código público (nunca a chave nem o e-mail).
export default function Convite({ codigo }) {
  const link = `${window.location.origin}/?convite=${codigo}`;
  const [copia, setCopia] = useState(null); // null, "ok" ou "erro"

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setCopia("ok");
    } catch {
      setCopia("erro"); // sem permissão ou navegador sem suporte
    }
  }

  return (
    <section className="convite" aria-labelledby="convite-titulo">
      <h2 id="convite-titulo">Convide quem estuda com você</h2>
      <p>Este é o seu link. Envie para amigos que também estudam TI.</p>
      <label htmlFor="convite-link" className="so-leitor">Seu link de convite</label>
      <input
        id="convite-link"
        type="text"
        readOnly
        value={link}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /* Enter não envia o formulário */
      />
      <button type="button" onClick={copiar}>Copiar link</button>
      <p className={"mensagem " + (copia === "erro" ? "erro" : "sucesso")} role="status">
        {copia === "ok" ? "Link copiado!" : copia === "erro" ? "Não foi possível copiar. Selecione o link e copie." : ""}
      </p>
    </section>
  );
}
