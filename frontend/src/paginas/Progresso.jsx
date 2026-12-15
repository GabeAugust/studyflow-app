import { useEffect, useRef, useState } from "react";
import CorMateria from "../componentes/CorMateria.jsx";
import { apagarRegistro, lerProgresso } from "../api.js";
import { formatarMinutos } from "../tempo.js";

// Textos do briefing 6.10, 6.5 e 6.14
const FALHA_ABRIR = "Não foi possível carregar seu progresso. Tente de novo.";
const FALHA_SALVAR = "Não foi possível salvar. Tente de novo.";
const NAO_ENCONTRADO = "Não encontramos este item.";

// "2026-12-14" -> "14/12" (mesmo formato do período na tela de metas)
function diaMes(data) {
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes}`;
}

// Texto da sequência (briefing 6.5)
function textoSequencia(n) {
  if (n === 0) return "Estude hoje para começar uma sequência.";
  if (n === 1) return "1 dia seguido estudando";
  return `${n} dias seguidos estudando`;
}

// Barra verde com o número ao lado. A barra não passa de 100%; o texto mostra o valor real.
function BarraMeta({ meta }) {
  const alvo = meta.alvo_min;
  const parte = Math.min(meta.feito_min, alvo);
  const porcentagem = Math.round((parte / alvo) * 100);
  const texto = `${formatarMinutos(meta.feito_min)} de ${formatarMinutos(alvo)}`;
  return (
    <div className="progresso-meta">
      <div className="barra" role="progressbar" aria-label={`Progresso de ${meta.materia_nome}`}
        aria-valuemin={0} aria-valuemax={alvo} aria-valuenow={parte} aria-valuetext={texto}>
        <div className="barra-cheia" style={{ width: `${porcentagem}%` }} />
      </div>
      <span>{texto}</span>
    </div>
  );
}

export default function Progresso() {
  const [dados, setDados] = useState(null); // { metas, sequencia, registros }; null = carregando
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [apagando, setApagando] = useState(null); // registro que espera confirmação
  const [aviso, setAviso] = useState(""); // texto lido em voz alta (aria-live)
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false);
  const botaoCancelar = useRef(null);

  async function carregar() {
    const r = await lerProgresso();
    if (r.estado === "ok") {
      setDados(r.dados);
      setFalhouAbrir(false);
    } else {
      setFalhouAbrir(true);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  // Na confirmação, o foco vai para "Cancelar"
  useEffect(() => {
    if (apagando && botaoCancelar.current) botaoCancelar.current.focus();
  }, [apagando]);

  async function apagar() {
    if (jaEnviando.current) return; // não envia duas vezes
    jaEnviando.current = true;
    const registro = apagando;
    setEnviando(true);
    setAviso("");
    const r = await apagarRegistro(registro.id);
    jaEnviando.current = false;
    setEnviando(false);
    setApagando(null);
    if (r === "ok") {
      await carregar(); // metas e sequência mudam na hora
    } else if (r === "nao_encontrado") {
      await carregar();
      setAviso(NAO_ENCONTRADO);
    } else {
      setAviso(FALHA_SALVAR);
    }
  }

  if (falhouAbrir && dados === null) {
    return (
      <>
        <p className="mensagem erro" role="alert">{FALHA_ABRIR}</p>
        <button type="button" onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</button>
      </>
    );
  }
  if (dados === null) return null; // ainda carregando

  return (
    <>
      <h1>Seu progresso</h1>
      <p className={"mensagem" + (aviso === FALHA_SALVAR ? " erro" : " sucesso")} aria-live="polite">{aviso}</p>

      <section aria-labelledby="titulo-metas">
        <h2 id="titulo-metas">Metas desta semana</h2>
        {dados.metas.length === 0 ? (
          <p>Você ainda não tem metas nesta semana.</p>
        ) : (
          <ul className="lista-materias">
            {dados.metas.map((m) => (
              <li key={m.id}>
                <div className="materia-linha">
                  <CorMateria cor={m.materia_cor} />
                  <div className="materia-texto">
                    <strong>{m.tipo === "tempo" ? m.materia_nome : `${m.descricao} (${m.materia_nome})`}</strong>
                    {m.tipo === "tarefa" && <span>{m.concluida ? "Concluída" : "A fazer"}</span>}
                  </div>
                </div>
                {m.tipo === "tempo" && <BarraMeta meta={m} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-sequencia">
        <h2 id="titulo-sequencia">Sequência</h2>
        <p>{textoSequencia(dados.sequencia)}</p>
      </section>

      <section aria-labelledby="titulo-registros">
        <h2 id="titulo-registros">Estudos dos últimos 7 dias</h2>
        {dados.registros.length === 0 ? (
          <p>Nenhum estudo registrado nos últimos 7 dias.</p>
        ) : (
          <ul className="lista-materias">
            {dados.registros.map((r) => {
              const texto = `${diaMes(r.dia)}: ${formatarMinutos(r.minutos)} de ${r.materia_nome}`;
              return (
                <li key={r.id}>
                  <div className="materia-linha">
                    <CorMateria cor={r.materia_cor} />
                    <div className="materia-texto"><span>{texto}</span></div>
                  </div>
                  <div className="materia-botoes">
                    <button type="button" className="secundario" onClick={() => { setAviso(""); setApagando(r); }}>
                      Apagar<span className="so-leitor"> {texto}</span>
                    </button>
                  </div>
                  {apagando && apagando.id === r.id && (
                    <div className="confirmacao" role="group" aria-labelledby="confirmar-apagar-registro"
                      onKeyDown={(e) => { if (e.key === "Escape" && !enviando) setApagando(null); }}>
                      <p id="confirmar-apagar-registro">Apagar este registro? O progresso das metas volta atrás.</p>
                      <button type="button" onClick={apagar} disabled={enviando}>Sim, apagar</button>
                      <button type="button" className="secundario" ref={botaoCancelar}
                        onClick={() => setApagando(null)} disabled={enviando}>Cancelar</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
