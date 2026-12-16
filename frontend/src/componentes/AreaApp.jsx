import { useEffect, useState } from "react";
import Menu from "./Menu.jsx";
import Rodape from "./Rodape.jsx";
import { irParaEntrarSemSessao } from "../navegacao.jsx";
import { lerConta } from "../api.js";

// Telas já no visual novo (fase 4). As outras continuam com o CSS antigo, sempre claras.
const TELAS_NOVAS = ["/hoje", "/metas", "/materias", "/progresso", "/configuracoes"];

// Invólucro de toda tela do app: confere a sessão, mostra o menu e só então a tela.
// Sem sessão (401), vai para /entrar com o aviso. Enquanto confere, não mostra conteúdo.
// render: função que recebe o nome da pessoa e devolve o conteúdo da tela.
export default function AreaApp({ rota, render }) {
  const [conta, setConta] = useState(null); // { nome, email }; null = ainda não sabemos
  const [falhou, setFalhou] = useState(false); // não deu para conferir a sessão (rede, 503...)
  const [tentativa, setTentativa] = useState(0); // "Tentar de novo" soma 1 e confere outra vez

  useEffect(() => {
    let ativo = true;
    lerConta().then((r) => {
      if (!ativo) return;
      if (r.estado === "ok") {
        setConta({ nome: r.nome, email: r.email });
        setFalhou(false);
      } else if (r.estado === "sem_sessao") {
        irParaEntrarSemSessao();
      } else {
        setFalhou(true);
      }
    });
    return () => { ativo = false; };
  }, [tentativa]);

  // Texto do briefing 6.14. Sem menu nem dados da tela até a conferência dar certo.
  if (falhou) {
    return (
      <>
        <main className="container conta">
          <p className="mensagem erro" role="alert">Não foi possível abrir o StudyFlow agora. Tente de novo.</p>
          <button type="button" onClick={() => { setFalhou(false); setTentativa(tentativa + 1); }}>
            Tentar de novo
          </button>
        </main>
        <Rodape />
      </>
    );
  }

  if (conta === null) return null;

  const nova = TELAS_NOVAS.includes(rota);
  return (
    // No computador sobra o espaço da barra lateral; no celular, o das abas
    <div className={"min-h-dvh pb-16 lg:pb-0 lg:pl-60 " + (nova ? "app-novo flex flex-col text-texto" : "bg-white text-[#0F172A]")}>
      <Menu rota={rota} conta={conta} />
      <main className={nova ? "mx-auto w-full max-w-[1100px] flex-1 p-4 lg:p-8" : "container conta"}>{render(conta.nome)}</main>
    </div>
  );
}
