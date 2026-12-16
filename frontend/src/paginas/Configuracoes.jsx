import { useEffect, useState } from "react";
import TempoLivre from "../componentes/TempoLivre.jsx";
import ApagarConta from "../componentes/ApagarConta.jsx";
import { Link, ir } from "../navegacao.jsx";
import { lerConta, sairDaConta } from "../api.js";

// Tela 6.11
export default function Configuracoes() {
  const [conta, setConta] = useState(null); // { nome, email }

  useEffect(() => {
    lerConta().then((r) => {
      if (r.estado === "ok") setConta({ nome: r.nome, email: r.email });
    });
  }, []);

  async function sair() {
    await sairDaConta();
    ir("/", true);
  }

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

      {/* No computador, "Sair" fica na barra lateral */}
      <button type="button" className="secundario lg:hidden" onClick={sair}>Sair</button>
      <p className="mt-6 text-center text-sm text-[#475569]">StudyFlow é um projeto criado para fins de estudo.</p>
    </>
  );
}
