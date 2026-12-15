import Topo from "../componentes/Topo.jsx";
import Beneficios from "../componentes/Beneficios.jsx";
import Rodape from "../componentes/Rodape.jsx";
import { lerEntrada } from "../entrada.js";

// Landing page: topo com formulário, benefícios e rodapé
export default function Inicio() {
  const entrada = lerEntrada();
  return (
    <>
      <Topo entrada={entrada} />
      <Beneficios />
      <Rodape />
    </>
  );
}
