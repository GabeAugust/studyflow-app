import Rodape from "../componentes/Rodape.jsx";

// Página só com o título. A tela completa vem em outra tarefa.
export default function Simples({ titulo }) {
  return (
    <>
      <main className="container privacidade">
        <h1>{titulo}</h1>
      </main>
      <Rodape />
    </>
  );
}
