import { useEffect, useState } from "react";
import Topo from "../componentes/Topo.jsx";
import Beneficios from "../componentes/Beneficios.jsx";
import ComoFunciona from "../componentes/ComoFunciona.jsx";
import Rodape from "../componentes/Rodape.jsx";
import { ir, lerAvisoContaApagada, limparAvisoContaApagada } from "../navegacao.jsx";
import { lerConta } from "../api.js";

// Página inicial: topo, benefícios, passos, chamada final e rodapé
export default function Inicio() {
  // Aviso de conta apagada: lido uma vez e logo apagado da memória (recarregar não mostra mais)
  const [contaApagada] = useState(lerAvisoContaApagada);
  useEffect(() => {
    limparAvisoContaApagada();
  }, []);

  // Quem já tem sessão vai direto para /hoje
  useEffect(() => {
    let ativo = true;
    lerConta().then((r) => {
      if (ativo && r.estado === "ok") ir("/hoje", true);
    });
    return () => { ativo = false; };
  }, []);

  return (
    <div className="app-novo flex min-h-dvh flex-col text-texto">
      {contaApagada && (
        <p className="mensagem sucesso mx-4 my-3" role="status">Sua conta e seus dados foram apagados.</p>
      )}
      <Topo />
      <main className="flex-1">
        <Beneficios />
        <ComoFunciona />
      </main>
      <Rodape novo />
    </div>
  );
}
