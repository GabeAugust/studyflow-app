import { useEffect, useState } from "react";
import TempoLivre from "../componentes/TempoLivre.jsx";
import ApagarConta from "../componentes/ApagarConta.jsx";
import { Link } from "../navegacao.jsx";
import { lerConta } from "../api.js";

// Tela 6.11
export default function Configuracoes() {
  const [conta, setConta] = useState(null); // { nome, email }

  useEffect(() => {
    lerConta().then((r) => {
      if (r.estado === "ok") setConta({ nome: r.nome, email: r.email });
    });
  }, []);

  return (
    <>
      <h1>Configurações</h1>

      <TempoLivre />

      <section className="sua-conta" aria-labelledby="titulo-conta">
        <h2 id="titulo-conta">Sua conta</h2>
        {conta && (
          <>
            <p>Nome: {conta.nome}</p>
            <p>E-mail: {conta.email}</p>
          </>
        )}
        <p><Link href="/privacidade">Privacidade</Link></p>
        <ApagarConta />
      </section>
    </>
  );
}
