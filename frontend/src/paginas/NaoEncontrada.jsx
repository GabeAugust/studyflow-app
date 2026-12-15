import Rodape from "../componentes/Rodape.jsx";
import { Link } from "../navegacao.jsx";

// Texto do briefing 6.14
export default function NaoEncontrada() {
  return (
    <>
      <main className="container privacidade">
        <h1>Página não encontrada.</h1>
        <p><Link href="/">Voltar ao início</Link></p>
      </main>
      <Rodape />
    </>
  );
}
