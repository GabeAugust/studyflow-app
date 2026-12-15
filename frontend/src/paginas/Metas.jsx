import { useEffect, useRef, useState } from "react";
import CorMateria from "../componentes/CorMateria.jsx";
import { Link } from "../navegacao.jsx";
import { apagarMeta, listarMaterias, listarMetas, marcarMeta, repetirMetas, salvarMeta } from "../api.js";
import { formatarMinutos } from "../tempo.js";

// Textos do briefing 6.7 e 6.14
const ERROS = {
  tempo_fora: { campo: "tempo", texto: "Escolha entre 15 minutos e 40 horas." },
  tarefa_vazia: { campo: "tarefa", texto: "Descreva a tarefa." },
  tarefa_longa: { campo: "tarefa", texto: "Use até 80 caracteres." },
};
const FALHA_SALVAR = "Não foi possível salvar. Tente de novo.";
const FALHA_ABRIR = "Não foi possível abrir o StudyFlow agora. Tente de novo.";
const NAO_ENCONTRADO = "Não encontramos este item.";

// "2026-12-14" -> "14/12" (a semana vem pronta da API, não é calculada aqui)
function diaMes(data) {
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes}`;
}

// Texto da meta na lista (briefing 6.7)
function textoDaMeta(m) {
  return m.tipo === "tempo" ? `${formatarMinutos(m.alvo_min)} de ${m.materia_nome}` : `${m.descricao} (${m.materia_nome})`;
}

// Lê um campo numérico; vazio ou inválido vira 0
function numero(texto) {
  const n = parseInt(texto, 10);
  return Number.isNaN(n) ? 0 : n;
}

export default function Metas() {
  const [semana, setSemana] = useState(null); // { semana_inicio, semana_fim }; null = carregando
  const [metas, setMetas] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [form, setForm] = useState(null); // null = fechado; senão { id, materia_id, tipo, horas, minutos, descricao }
  const [erroForm, setErroForm] = useState(null); // { campo: "tempo" | "tarefa" | "geral", texto }
  const [apagando, setApagando] = useState(null); // meta que espera confirmação
  const [aviso, setAviso] = useState(""); // texto lido em voz alta (aria-live)
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const campoTempo = useRef(null);
  const campoTarefa = useRef(null);
  const campoMateria = useRef(null);
  const botaoNova = useRef(null);
  const botaoCancelarApagar = useRef(null);

  // Lê metas e matérias. Devolve true se deu certo.
  async function carregar() {
    const [rm, rt] = await Promise.all([listarMetas(), listarMaterias()]);
    if (rm.estado === "ok" && rt.estado === "ok") {
      setSemana({ semana_inicio: rm.dados.semana_inicio, semana_fim: rm.dados.semana_fim });
      setMetas(rm.dados.metas);
      setMaterias(rt.lista);
      setFalhouAbrir(false);
      return true;
    }
    setFalhouAbrir(true);
    return false;
  }

  useEffect(() => {
    carregar();
  }, []);

  // Abre o formulário e leva o foco para o primeiro campo; apagando, o foco vai para "Cancelar"
  useEffect(() => {
    if (form && campoMateria.current) campoMateria.current.focus();
  }, [form === null, form && form.id]);
  useEffect(() => {
    if (apagando && botaoCancelarApagar.current) botaoCancelarApagar.current.focus();
  }, [apagando]);

  function abrirForm(meta) {
    setAviso("");
    setErroForm(null);
    setApagando(null);
    if (meta) {
      setForm({
        id: meta.id,
        materia_id: String(meta.materia_id),
        tipo: meta.tipo,
        horas: meta.tipo === "tempo" ? String(Math.floor(meta.alvo_min / 60)) : "",
        minutos: meta.tipo === "tempo" ? String(meta.alvo_min % 60) : "",
        descricao: meta.descricao || "",
      });
    } else {
      setForm({ id: null, materia_id: String(materias[0].id), tipo: "tempo", horas: "", minutos: "", descricao: "" });
    }
  }

  function fecharForm() {
    setForm(null);
    setErroForm(null);
    setTimeout(() => botaoNova.current && botaoNova.current.focus(), 0);
  }

  function mudar(campo, valor) {
    setForm({ ...form, [campo]: valor });
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (jaEnviando.current) return; // não envia duas vezes
    jaEnviando.current = true;
    setEnviando(true);
    setErroForm(null);
    const dados = { materia_id: Number(form.materia_id), tipo: form.tipo };
    if (form.tipo === "tempo") dados.alvo_min = numero(form.horas) * 60 + numero(form.minutos);
    else dados.descricao = form.descricao;
    const r = await salvarMeta(form.id, dados);
    jaEnviando.current = false;
    setEnviando(false);
    if (r.estado === "ok") {
      await carregar();
      fecharForm();
      setAviso("Meta salva.");
    } else if (r.estado === "erro") {
      const erro = ERROS[r.codigo];
      setErroForm(erro);
      const campo = erro.campo === "tempo" ? campoTempo : campoTarefa;
      setTimeout(() => campo.current && campo.current.focus(), 0);
    } else if (r.estado === "nao_encontrado") {
      // A meta ou a matéria sumiu: atualiza a lista e avisa
      await carregar();
      fecharForm();
      setAviso(NAO_ENCONTRADO);
    } else {
      setErroForm({ campo: "geral", texto: FALHA_SALVAR });
    }
  }

  // Marca ou desmarca uma tarefa; a etiqueta muda com a resposta da API
  async function alternar(meta) {
    if (jaEnviando.current) return;
    jaEnviando.current = true;
    setAviso("");
    const r = await marcarMeta(meta.id, !meta.concluida);
    jaEnviando.current = false;
    if (r.estado === "ok") {
      setMetas(metas.map((m) => (m.id === meta.id ? r.meta : m)));
    } else if (r.estado === "nao_encontrado") {
      await carregar();
      setAviso(NAO_ENCONTRADO);
    } else {
      setAviso(FALHA_SALVAR);
    }
  }

  // Copia as metas da semana passada. O botão fica desativado enquanto o pedido está em andamento
  async function repetir() {
    if (jaEnviando.current) return;
    jaEnviando.current = true;
    setEnviando(true);
    setAviso("");
    const r = await repetirMetas();
    if (r === "ok") {
      await carregar();
      setAviso("Metas da semana passada copiadas.");
    } else if (r === "nada_para_repetir") {
      setAviso("A semana passada não tem metas para copiar.");
    } else {
      setAviso(FALHA_SALVAR);
    }
    jaEnviando.current = false;
    setEnviando(false);
  }

  async function apagar() {
    if (jaEnviando.current) return;
    jaEnviando.current = true;
    const meta = apagando;
    setEnviando(true);
    const r = await apagarMeta(meta.id);
    jaEnviando.current = false;
    setEnviando(false);
    setApagando(null);
    if (r === "ok") {
      await carregar();
    } else if (r === "nao_encontrado") {
      await carregar();
      setAviso(NAO_ENCONTRADO);
    } else {
      setAviso(FALHA_SALVAR); // o briefing não tem texto próprio para falha ao apagar
    }
  }

  if (falhouAbrir && semana === null) {
    return (
      <>
        <p className="mensagem erro" role="alert">{FALHA_ABRIR}</p>
        <button type="button" onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</button>
      </>
    );
  }
  if (semana === null) return null; // ainda carregando: nada de dados antes da hora

  const erroTempo = erroForm && erroForm.campo === "tempo";
  const erroTarefa = erroForm && erroForm.campo === "tarefa";

  return (
    <>
      <h1>Metas da semana</h1>
      <p>Semana de {diaMes(semana.semana_inicio)} a {diaMes(semana.semana_fim)}</p>

      {materias.length === 0 ? (
        <p>Cadastre uma matéria antes de criar metas. <Link href="/materias">Ir para matérias</Link></p>
      ) : (
        !form && (
          <>
            <button type="button" className="botao-nova" ref={botaoNova} onClick={() => abrirForm(null)}>
              Nova meta
            </button>
            <button type="button" className="secundario" onClick={repetir} disabled={enviando}>
              Repetir metas da semana passada
            </button>
          </>
        )
      )}

      <p className={"mensagem" + (aviso === FALHA_SALVAR ? " erro" : " sucesso")} aria-live="polite">{aviso}</p>

      {form && (
        <form className="form form-materia" onSubmit={salvar} noValidate>
          <h2>{form.id ? "Editar meta" : "Nova meta"}</h2>

          <label htmlFor="meta-materia">Matéria ou curso</label>
          <select id="meta-materia" ref={campoMateria} value={form.materia_id} onChange={(e) => mudar("materia_id", e.target.value)}>
            {materias.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>

          <label htmlFor="meta-tipo">Tipo de meta</label>
          <select id="meta-tipo" value={form.tipo} onChange={(e) => { setErroForm(null); mudar("tipo", e.target.value); }}>
            <option value="tempo">Tempo de estudo</option>
            <option value="tarefa">Tarefa</option>
          </select>

          {form.tipo === "tempo" ? (
            <fieldset className="campos-tempo">
              <legend>Quanto tempo na semana?</legend>
              <div className="horas-minutos">
                <div>
                  <label htmlFor="meta-horas">Horas</label>
                  <input
                    id="meta-horas" type="number" min="0" inputMode="numeric"
                    ref={campoTempo} value={form.horas} onChange={(e) => mudar("horas", e.target.value)}
                    aria-invalid={erroTempo ? true : undefined}
                    aria-describedby={erroTempo ? "erro-meta-tempo" : undefined}
                  />
                </div>
                <div>
                  <label htmlFor="meta-minutos">Minutos</label>
                  <input
                    id="meta-minutos" type="number" min="0" inputMode="numeric"
                    value={form.minutos} onChange={(e) => mudar("minutos", e.target.value)}
                    aria-invalid={erroTempo ? true : undefined}
                    aria-describedby={erroTempo ? "erro-meta-tempo" : undefined}
                  />
                </div>
              </div>
              {erroTempo && <p id="erro-meta-tempo" className="mensagem erro" role="alert">{erroForm.texto}</p>}
            </fieldset>
          ) : (
            <>
              <label htmlFor="meta-tarefa">O que você quer concluir?</label>
              <input
                id="meta-tarefa" type="text" placeholder="Terminar o módulo 3"
                ref={campoTarefa} value={form.descricao} onChange={(e) => mudar("descricao", e.target.value)}
                aria-invalid={erroTarefa ? true : undefined}
                aria-describedby={erroTarefa ? "erro-meta-tarefa" : undefined}
              />
              {erroTarefa && <p id="erro-meta-tarefa" className="mensagem erro" role="alert">{erroForm.texto}</p>}
            </>
          )}

          <button type="submit" disabled={enviando}>Salvar</button>
          <button type="button" className="secundario" onClick={fecharForm} disabled={enviando}>Cancelar</button>
          {erroForm && erroForm.campo === "geral" && (
            <p className="mensagem erro" role="alert">{erroForm.texto}</p>
          )}
        </form>
      )}

      {metas.length === 0 ? (
        <p>Nenhuma meta para esta semana ainda.</p>
      ) : (
        <ul className="lista-materias">
          {metas.map((m) => (
            <li key={m.id}>
              <div className="materia-linha">
                <CorMateria cor={m.materia_cor} />
                <div className="materia-texto">
                  <strong>{textoDaMeta(m)}</strong>
                  {m.concluida && <span className="etiqueta">{m.tipo === "tempo" ? "Cumprida" : "Concluída"}</span>}
                </div>
              </div>
              <div className="materia-botoes">
                {m.tipo === "tarefa" && (
                  <button type="button" className="secundario" onClick={() => alternar(m)}>
                    {m.concluida ? "Desmarcar" : "Marcar como concluída"}<span className="so-leitor">: {textoDaMeta(m)}</span>
                  </button>
                )}
                <button type="button" className="secundario" onClick={() => abrirForm(m)}>
                  Editar<span className="so-leitor"> {textoDaMeta(m)}</span>
                </button>
                <button type="button" className="secundario" onClick={() => { setForm(null); setAviso(""); setApagando(m); }}>
                  Apagar<span className="so-leitor"> {textoDaMeta(m)}</span>
                </button>
              </div>
              {apagando && apagando.id === m.id && (
                <div className="confirmacao" role="group" aria-labelledby="confirmar-apagar-meta"
                  onKeyDown={(e) => { if (e.key === "Escape") setApagando(null); }}>
                  <p id="confirmar-apagar-meta">Apagar esta meta? Seus registros de estudo continuam salvos.</p>
                  <button type="button" onClick={apagar} disabled={enviando}>Sim, apagar</button>
                  <button type="button" className="secundario" ref={botaoCancelarApagar}
                    onClick={() => setApagando(null)} disabled={enviando}>Cancelar</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
