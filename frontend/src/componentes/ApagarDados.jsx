import { useEffect, useRef, useState } from "react";
import { apagarDados } from "../api.js";
import { Button } from "@/componentes/ui/button";
import { Input } from "@/componentes/ui/input";

// Texto de cada resultado (do briefing)
const MENSAGENS = {
  ok: "Pronto. Se este e-mail estava na lista, os dados foram apagados.",
  invalido: "Confira o e-mail. O formato certo é voce@exemplo.com.",
  falha: "Não foi possível apagar seus dados. Tente de novo em instantes.",
};

// Formato simples: algo@algo.algo (a API confere de novo)
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ApagarDados() {
  const [email, setEmail] = useState("");
  const [confirmando, setConfirmando] = useState(false); // mostra "Quer mesmo apagar?"
  const [resultado, setResultado] = useState(null); // null ou chave de MENSAGENS
  const [enviando, setEnviando] = useState(false);
  const botaoApagar = useRef(null);
  const botaoCancelar = useRef(null);

  const devolverFoco = useRef(false);

  // Ao abrir a confirmação, o foco vai para "Cancelar" (a opção segura).
  // Ao fechar, volta para "Apagar meus dados" (só depois de ele ser reativado).
  useEffect(() => {
    if (confirmando) botaoCancelar.current.focus();
    else if (devolverFoco.current) {
      devolverFoco.current = false;
      botaoApagar.current.focus();
    }
  }, [confirmando]);

  // Primeiro passo: confere o formato e pede confirmação (ainda não chama a API)
  function aoEnviar(evento) {
    evento.preventDefault();
    if (!FORMATO_EMAIL.test(email.trim())) {
      setResultado("invalido");
      return;
    }
    setResultado(null);
    setConfirmando(true);
  }

  function cancelar() {
    devolverFoco.current = true;
    setConfirmando(false);
  }

  // Segundo passo: só aqui a API é chamada
  async function apagar() {
    setEnviando(true);
    const r = await apagarDados(email.trim());
    setResultado(r);
    if (r === "ok") setEmail("");
    devolverFoco.current = true;
    setConfirmando(false);
    setEnviando(false);
  }

  return (
    <form className="mb-2 mt-4 flex flex-col" onSubmit={aoEnviar} noValidate>
      <label htmlFor="email-exclusao" className="mb-1.5 font-semibold">Seu e-mail</label>
      <Input
        id="email-exclusao"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="voce@exemplo.com"
        value={email}
        disabled={confirmando}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button type="submit" className="mt-3 w-full" ref={botaoApagar} disabled={confirmando}>
        Apagar meus dados
      </Button>
      {confirmando && (
        <div
          className="mt-3 flex flex-col gap-2 rounded border-0 border-l-[6px] border-solid border-roxo bg-ativo p-3"
          role="group"
          aria-labelledby="confirmacao-texto"
          onKeyDown={(e) => { if (e.key === "Escape") cancelar(); }}
        >
          <p id="confirmacao-texto" className="m-0 font-semibold">Quer mesmo apagar seus dados? Não dá para desfazer.</p>
          <Button onClick={apagar} disabled={enviando}>Sim, apagar</Button>
          <Button variante="contorno" ref={botaoCancelar} onClick={cancelar} disabled={enviando}>
            Cancelar
          </Button>
        </div>
      )}
      <p className={"mensagem " + (resultado === "ok" ? "sucesso" : "erro")} aria-live="polite">
        {resultado ? MENSAGENS[resultado] : ""}
      </p>
    </form>
  );
}
