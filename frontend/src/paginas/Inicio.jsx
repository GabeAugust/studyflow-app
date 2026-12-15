import Topo from "../componentes/Topo.jsx";
import Beneficios from "../componentes/Beneficios.jsx";
import ComoFunciona from "../componentes/ComoFunciona.jsx";
import Rodape from "../componentes/Rodape.jsx";

// Página inicial: topo, benefícios, passos, chamada final e rodapé
export default function Inicio() {
  return (
    <>
      <Topo />
      <Beneficios />
      <ComoFunciona />
      <Rodape />
    </>
  );
}
