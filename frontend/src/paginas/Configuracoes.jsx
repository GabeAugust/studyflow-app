import { useEffect, useState } from "react";
import TempoLivre from "../componentes/TempoLivre.jsx";
import ApagarConta from "../componentes/ApagarConta.jsx";
import { Link, ir } from "../navegacao.jsx";
import { lerConta, sairDaConta } from "../api.js";
import { Button } from "@/componentes/ui/button";
import { Card, CardTitle } from "@/componentes/ui/card";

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
      <h1 className="m-0 mb-4 text-2xl font-bold lg:mb-6 lg:text-[28px]">Configurações</h1>

      {/* No computador: tempo livre à esquerda, conta à direita */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <Card aria-labelledby="titulo-tempo-livre">
          <TempoLivre />
        </Card>

        <Card aria-labelledby="titulo-conta">
          <CardTitle id="titulo-conta">Sua conta</CardTitle>
          {conta && (
            <div className="mt-2 break-words">
              <p className="m-0">Nome: {conta.nome}</p>
              <p className="m-0">E-mail: {conta.email}</p>
            </div>
          )}
          <p className="my-3">
            <Link className="inline-flex min-h-11 items-center text-link" href="/privacidade">Privacidade</Link>
          </p>
          <ApagarConta />
        </Card>
      </div>

      {/* No computador, "Sair" fica na barra lateral */}
      <Button variante="contorno" className="mt-4 w-full lg:hidden" onClick={sair}>Sair</Button>
      <p className="mt-6 text-center text-sm text-secundario">StudyFlow é um projeto criado para fins de estudo.</p>
    </>
  );
}
