import { useEffect, useState } from "react";
import Convite from "../componentes/Convite.jsx";
import Rodape from "../componentes/Rodape.jsx";
import { consultarConvites } from "../api.js";
import { comEntrada } from "../entrada.js";

const NAO_ENCONTRADO = "Não encontramos este convite. Confira o link.";
const ERRO_CARREGAR = "Não foi possível carregar seus convites. Tente de novo.";

// Página "Seus convites": a chave vem depois do # (o navegador não a envia ao servidor)
export default function Convites() {
  const [chave, setChave] = useState(window.location.hash.slice(1));

  // Se só o # do endereço mudar, a página lê a chave de novo
  useEffect(() => {
    const aoMudar = () => setChave(window.location.hash.slice(1));
    window.addEventListener("hashchange", aoMudar);
    return () => window.removeEventListener("hashchange", aoMudar);
  }, []);
  // Chave com formato errado (ou ausente): nem chama a API
  const chaveValida = /^[A-Za-z0-9_-]{32}$/.test(chave);

  // dados: null (carregando), { estado: "ok", codigo, total }, "nao_encontrado" ou "falha"
  const [dados, setDados] = useState(null);
  const [tentativa, setTentativa] = useState(0); // muda ao clicar em "Tentar de novo"

  useEffect(() => {
    if (!chaveValida) {
      setDados("nao_encontrado");
      return;
    }
    let ativo = true;
    setDados(null);
    consultarConvites(chave).then((r) => {
      if (ativo) setDados(r.estado === "ok" ? r : r.estado);
    });
    return () => { ativo = false; };
  }, [chave, chaveValida, tentativa]);

  return (
    <>
      <main className="container privacidade" aria-busy={dados === null}>
        <h1>Seus convites</h1>
        {dados === "nao_encontrado" && <p className="mensagem erro" role="alert">{NAO_ENCONTRADO}</p>}
        {dados === "falha" && (
          <div className="form form-exclusao">
            <p className="mensagem erro" role="alert">{ERRO_CARREGAR}</p>
            <button type="button" onClick={() => setTentativa(tentativa + 1)}>Tentar de novo</button>
          </div>
        )}
        {dados && dados.estado === "ok" && (
          <div className="form form-exclusao form-convites">
            <Convite codigo={dados.codigo} total={dados.total} />
          </div>
        )}
        <p><a href={comEntrada("/")}>Voltar ao início</a></p>
      </main>
      <Rodape />
    </>
  );
}
