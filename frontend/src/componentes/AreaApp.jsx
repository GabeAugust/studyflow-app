import { useEffect, useState } from "react";
import Menu from "./Menu.jsx";
import Rodape from "./Rodape.jsx";
import { irParaEntrarSemSessao } from "../navegacao.jsx";
import { lerConta } from "../api.js";

// Invólucro de toda tela do app: confere a sessão, mostra o menu e só então a tela.
// Sem sessão (401), vai para /entrar com o aviso. Enquanto confere, não mostra conteúdo.
// render: função que recebe o nome da pessoa e devolve o conteúdo da tela.
export default function AreaApp({ rota, render }) {
  const [nome, setNome] = useState(null); // null = ainda não sabemos

  useEffect(() => {
    let ativo = true;
    lerConta().then((r) => {
      if (!ativo) return;
      if (r.estado === "ok") setNome(r.nome);
      else if (r.estado === "sem_sessao") irParaEntrarSemSessao();
    });
    return () => { ativo = false; };
  }, []);

  if (nome === null) return null;

  return (
    <>
      <Menu rota={rota} />
      <main className="container conta">{render(nome)}</main>
      <Rodape />
    </>
  );
}
