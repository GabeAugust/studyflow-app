import { useEffect, useRef, useState } from "react";
import { entrarNoPainel, lerPainel, sairDoPainel } from "../api.js";

// Textos (do briefing)
const AVISOS = {
  acesso_terminou: "Seu acesso terminou. Entre de novo.",
  incorreta: "Senha incorreta. Tente de novo.",
  muitas: "Muitas tentativas. Espere um pouco e tente de novo.",
  falha: "Não foi possível carregar o total. Tente de novo.",
};

// "2026-12-14" vira "14/12/2026". Troca só o texto, sem new Date (o fuso não muda o dia).
function dataBrasileira(dia) {
  const [ano, mes, dd] = dia.split("-");
  return `${dd}/${mes}/${ano}`;
}

// Origens na ordem da tela, com os nomes do briefing
const ORIGENS = [
  ["linkedin", "LinkedIn"],
  ["instagram", "Instagram"],
  ["indicacao", "Indicação"],
  ["direto", "Direto"],
];

// Respostas da pergunta opcional, na ordem da tela, com os nomes do briefing
const ESTUDOS = [
  ["faculdade", "Faculdade"],
  ["curso_tecnico", "Curso técnico"],
  ["bootcamp", "Bootcamp"],
  ["conta_propria", "Por conta própria"],
  ["sem_resposta", "Sem resposta"],
];

export default function Painel() {
  // carregando | senha (formulário) | ok (mostra o total) | erro (só o texto)
  const [tela, setTela] = useState("carregando");
  const [aviso, setAviso] = useState(null); // chave de AVISOS ou null
  const [total, setTotal] = useState(null);
  const [dias, setDias] = useState([]); // inscritos por dia, do mais novo ao mais antigo
  const [origens, setOrigens] = useState(null); // {linkedin, instagram, indicacao, direto}
  const [indicacoes, setIndicacoes] = useState(null); // {inscritos, pessoas}
  const [estudos, setEstudos] = useState(null); // {faculdade, curso_tecnico, ...}
  const [enviando, setEnviando] = useState(false);
  const campoSenha = useRef(null); // a senha fica só no campo, nunca em estado

  // Mostra o resultado de uma leitura do painel
  function mostrar(r) {
    setAviso(null);
    if (r.estado === "ok") {
      setTotal(r.total);
      setDias(r.dias);
      setOrigens(r.origens);
      setIndicacoes(r.indicacoes);
      setEstudos(r.estudos);
      setTela("ok");
    } else if (r.estado === "falha") {
      setTotal(null);
      setDias([]);
      setOrigens(null);
      setIndicacoes(null);
      setEstudos(null);
      setTela("erro");
    } else {
      setTotal(null);
      setDias([]);
      setOrigens(null);
      setIndicacoes(null);
      setEstudos(null);
      setTela("senha");
      if (r.estado === "acesso_terminou") setAviso("acesso_terminou");
    }
  }

  // Ao abrir a página: o cookie da sessão (se existir) decide o que aparece
  useEffect(() => {
    let ativo = true; // evita atualizar se a página sair antes da resposta
    lerPainel().then((r) => {
      if (ativo) mostrar(r);
    });
    return () => {
      ativo = false;
    };
  }, []);

  async function aoEntrar(evento) {
    evento.preventDefault();
    const senha = campoSenha.current.value;
    campoSenha.current.value = ""; // limpa o campo em toda tentativa
    setEnviando(true);
    const r = await entrarNoPainel(senha);
    if (r === "ok") {
      mostrar(await lerPainel());
    } else {
      setAviso(r === "incorreta" ? "incorreta" : r === "muitas" ? "muitas" : "falha");
    }
    setEnviando(false);
  }

  async function sair() {
    await sairDoPainel();
    setTotal(null); // sem números na tela
    setDias([]);
    setOrigens(null);
    setIndicacoes(null);
    setEstudos(null);
    setAviso(null);
    setTela("senha");
  }

  return (
    <div className="painel">
      <main className="container">
        <h1>Painel da lista de espera</h1>
        <section className="cartao" aria-live="polite">
          {/* Enquanto carrega, o cartão fica vazio */}
          {tela === "ok" && (
            <>
              <p className="rotulo">Total de inscritos</p>
              <p className="numero">{total}</p>
              {total === 0 && <p className="texto">Ainda não há inscritos.</p>}
              {/* Sem inscritos, o bloco não aparece */}
              {dias.length > 0 && (
                <section className="bloco-lista" aria-labelledby="por-dia-titulo">
                  <h2 id="por-dia-titulo">Inscritos por dia</h2>
                  <ul>
                    {dias.map((d) => (
                      <li key={d.dia}>
                        <span>{dataBrasileira(d.dia)}</span>
                        <strong>{d.total}</strong>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {/* Sempre as 4 origens (também com 0). Sem inscritos, o bloco não aparece. */}
              {total > 0 && origens && (
                <section className="bloco-lista" aria-labelledby="origens-titulo">
                  <h2 id="origens-titulo">De onde vieram</h2>
                  <ul>
                    {ORIGENS.map(([chave, nome]) => (
                      <li key={chave}>
                        <span>{nome}</span>
                        <strong>{origens[chave]}</strong>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {/* Só os 2 números (também com 0). Sem inscritos, o bloco não aparece. */}
              {total > 0 && indicacoes && (
                <section className="bloco-lista" aria-labelledby="indicacoes-titulo">
                  <h2 id="indicacoes-titulo">Indicações</h2>
                  <ul>
                    <li>
                      <span>Inscritos por indicação</span>
                      <strong>{indicacoes.inscritos}</strong>
                    </li>
                    <li>
                      <span>Pessoas que indicaram alguém</span>
                      <strong>{indicacoes.pessoas}</strong>
                    </li>
                  </ul>
                </section>
              )}
              {/* Sempre as 5 linhas (também com 0). Sem inscritos, o bloco não aparece. */}
              {total > 0 && estudos && (
                <section className="bloco-lista" aria-labelledby="estudos-titulo">
                  <h2 id="estudos-titulo">O que estudam</h2>
                  <ul>
                    {ESTUDOS.map(([chave, nome]) => (
                      <li key={chave}>
                        <span>{nome}</span>
                        <strong>{estudos[chave]}</strong>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <button type="button" className="secundario botao-sair" onClick={sair}>Sair</button>
            </>
          )}
          {/* Erro: só o texto, sem número */}
          {tela === "erro" && <p className="texto">{AVISOS.falha}</p>}
          {tela === "senha" && (
            <form className="form-senha" onSubmit={aoEntrar} noValidate>
              <label htmlFor="senha">Senha</label>
              <input
                id="senha"
                name="senha"
                type="password"
                autoComplete="current-password"
                ref={campoSenha}
              />
              <button type="submit" disabled={enviando}>Entrar</button>
              {aviso && <p className="texto">{AVISOS[aviso]}</p>}
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
