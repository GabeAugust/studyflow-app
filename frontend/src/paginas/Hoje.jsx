import { useEffect, useState } from "react";
import Rodape from "../componentes/Rodape.jsx";
import { irParaEntrarSemSessao } from "../navegacao.jsx";
import { lerConta } from "../api.js";

// Por enquanto /hoje só cumprimenta. O plano de hoje vem em outra tarefa.
export default function Hoje() {
  const [nome, setNome] = useState(null);

  // Sem sessão (401), vai para /entrar
  useEffect(() => {
    let ativo = true;
    lerConta().then((r) => {
      if (!ativo) return;
      if (r.estado === "ok") setNome(r.nome);
      else if (r.estado === "sem_sessao") irParaEntrarSemSessao();
    });
    return () => { ativo = false; };
  }, []);

  return (
    <>
      <main className="container conta">
        {nome !== null && <h1>Oi, {nome}!</h1>}
      </main>
      <Rodape />
    </>
  );
}
