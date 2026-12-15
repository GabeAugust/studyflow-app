import { useEffect, useState } from "react";
import { buscarTotal } from "../api.js";

export default function Painel() {
  const [estado, setEstado] = useState("carregando"); // carregando | ok | erro
  const [total, setTotal] = useState(null);

  // Carrega o total ao abrir a página
  useEffect(() => {
    let ativo = true; // evita atualizar se a página sair antes da resposta
    buscarTotal().then((n) => {
      if (!ativo) return;
      if (n === null) {
        setEstado("erro");
      } else {
        setTotal(n);
        setEstado("ok");
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <div className="painel">
      <main className="container">
        <h1>Painel da lista de espera</h1>
        <section className="cartao" aria-live="polite">
          {/* Enquanto carrega, o cartão fica vazio */}
          {estado === "ok" && (
            <>
              <p className="rotulo">Total de inscritos</p>
              <p className="numero">{total}</p>
              {total === 0 && <p className="texto">Ainda não há inscritos.</p>}
            </>
          )}
          {/* Erro: só o texto, sem número */}
          {estado === "erro" && (
            <p className="texto">Não foi possível carregar o total. Tente de novo.</p>
          )}
        </section>
      </main>
    </div>
  );
}
