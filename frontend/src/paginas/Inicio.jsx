import { useEffect } from "react";
import Topo from "../componentes/Topo.jsx";
import Beneficios from "../componentes/Beneficios.jsx";
import ComoFunciona from "../componentes/ComoFunciona.jsx";
import Rodape from "../componentes/Rodape.jsx";
import { ir } from "../navegacao.jsx";
import { lerConta } from "../api.js";

// Página inicial: topo, benefícios, passos, chamada final e rodapé
export default function Inicio() {
  // Quem já tem sessão vai direto para /hoje
  useEffect(() => {
    let ativo = true;
    lerConta().then((r) => {
      if (ativo && r.estado === "ok") ir("/hoje", true);
    });
    return () => { ativo = false; };
  }, []);

  return (
    <>
      <Topo />
      <Beneficios />
      <ComoFunciona />
      <Rodape />
    </>
  );
}
