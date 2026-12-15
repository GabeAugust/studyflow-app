import Topo from "../componentes/Topo.jsx";
import Beneficios from "../componentes/Beneficios.jsx";
import Rodape from "../componentes/Rodape.jsx";

// Lê "origem" e "convite" do endereço (ex.: /?origem=linkedin ou /?convite=0123456789abcdef).
// Só devolve os que existem. Nada é guardado no navegador.
function lerEntrada() {
  const params = new URLSearchParams(window.location.search);
  const entrada = {};
  if (params.get("origem")) entrada.origem = params.get("origem");
  if (params.get("convite")) entrada.convite = params.get("convite");
  return entrada;
}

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
