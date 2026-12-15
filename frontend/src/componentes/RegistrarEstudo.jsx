import { useEffect, useRef, useState } from "react";
import CorMateria from "./CorMateria.jsx";
import { Link } from "../navegacao.jsx";
import { criarRegistro, listarMaterias, listarMetas } from "../api.js";

// Textos do briefing 6.9 e 6.14
const ERRO_TEMPO = "Use de 5 minutos a 12 horas.";
const ERRO_DIA = "Escolha hoje ou um dos últimos 6 dias.";
const FALHA_REGISTRAR = "Não foi possível registrar. Tente de novo.";
const FALHA_ABRIR = "Não foi possível abrir o StudyFlow agora. Tente de novo.";
const ATALHOS = [
  { texto: "15 min", minutos: 15 },
  { texto: "30 min", minutos: 30 },
  { texto: "45 min", minutos: 45 },
  { texto: "1 h", minutos: 60 },
];

// Data local do navegador no formato AAAA-MM-DD, voltando "diasAtras" dias
function dataLocal(diasAtras) {
  const d = new Date();
  d.setDate(d.getDate() - diasAtras);
  const dois = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

// Janela para registrar estudo.
// Props: materiaId e minutos (opcionais, já preenchidos), aoFechar, aoSalvar(registro) (opcional).
export default function RegistrarEstudo({ materiaId, minutos, aoFechar, aoSalvar }) {
  const [materias, setMaterias] = useState(null); // null = carregando
  const [metas, setMetas] = useState([]);
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [materia, setMateria] = useState(materiaId ? String(materiaId) : "");
  const [tempo, setTempo] = useState(minutos ? String(minutos) : "");
  const [dia, setDia] = useState("hoje"); // hoje | ontem | outro
  const [outroDia, setOutroDia] = useState("");
  const [tarefa, setTarefa] = useState(""); // "" = Nenhuma
  const [erro, setErro] = useState(null); // { campo: "tempo" | "dia" | "geral", texto }
  const [enviando, setEnviando] = useState(false);
  const [salvou, setSalvou] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const janela = useRef(null);
  const campoTempo = useRef(null);
  const campoDia = useRef(null);

  // Abre como janela modal e, ao sair, devolve o foco ao botão que abriu
  useEffect(() => {
    const quemAbriu = document.activeElement;
    janela.current.showModal();
    return () => {
      if (quemAbriu && quemAbriu.focus) quemAbriu.focus();
    };
  }, []);

  // Quando o conteúdo aparece, leva o foco para o primeiro campo
  useEffect(() => {
    if (materias === null) return;
    const primeiro = janela.current.querySelector("input:checked, input, button");
    if (primeiro) primeiro.focus();
  }, [materias === null]);

  async function carregar() {
    const [rm, rt] = await Promise.all([listarMaterias(), listarMetas()]);
    if (rm.estado === "ok" && rt.estado === "ok") {
      setMaterias(rm.lista);
      setMetas(rt.dados.metas);
      setFalhouAbrir(false);
      // Sem matéria vinda de um bloco, começa na primeira
      setMateria((atual) => atual || (rm.lista.length > 0 ? String(rm.lista[0].id) : ""));
    } else {
      setFalhouAbrir(true);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  // Esc fecha; Tab fica preso dentro da janela
  function teclado(e) {
    if (e.key !== "Tab") return;
    const itens = [...janela.current.querySelectorAll("button, input, select")].filter((el) => !el.disabled && el.type !== "hidden");
    if (itens.length === 0) return;
    const primeiro = itens[0];
    const ultimo = itens[itens.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primeiro.focus();
    }
  }

  function trocarMateria(id) {
    setMateria(id);
    setTarefa(""); // volta para "Nenhuma"
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (jaEnviando.current) return; // não envia duas vezes
    // Confere tudo antes de chamar a API
    const textoTempo = tempo.trim();
    const minutosNum = /^\d+$/.test(textoTempo) ? Number(textoTempo) : null;
    if (minutosNum === null || minutosNum < 5 || minutosNum > 720) {
      setErro({ campo: "tempo", texto: ERRO_TEMPO });
      campoTempo.current.focus();
      return;
    }
    const diaEnviado = dia === "hoje" ? dataLocal(0) : dia === "ontem" ? dataLocal(1) : outroDia;
    if (!diaEnviado || diaEnviado > dataLocal(0) || diaEnviado < dataLocal(6)) {
      setErro({ campo: "dia", texto: ERRO_DIA });
      if (campoDia.current) campoDia.current.focus();
      return;
    }
    jaEnviando.current = true;
    setEnviando(true);
    setErro(null);
    const dados = { materia_id: Number(materia), minutos: minutosNum, dia: diaEnviado };
    if (tarefa) dados.concluir_meta_id = Number(tarefa);
    const r = await criarRegistro(dados);
    jaEnviando.current = false;
    setEnviando(false);
    if (r.estado === "ok") {
      setSalvou(true);
      if (aoSalvar) aoSalvar(r.registro);
    } else if (r.estado === "erro" && r.codigo === "tempo_fora") {
      setErro({ campo: "tempo", texto: ERRO_TEMPO });
    } else if (r.estado === "erro") {
      setErro({ campo: "dia", texto: ERRO_DIA });
    } else {
      setErro({ campo: "geral", texto: FALHA_REGISTRAR });
    }
  }

  // Só tarefas abertas da matéria escolhida
  const tarefasAbertas = metas.filter((m) => m.tipo === "tarefa" && !m.concluida && String(m.materia_id) === materia);
  const erroTempo = erro && erro.campo === "tempo";
  const erroDia = erro && erro.campo === "dia";

  let conteudo;
  if (salvou) {
    conteudo = (
      <>
        <p className="mensagem sucesso" role="status">Estudo registrado. Boa!</p>
        <button type="button" onClick={aoFechar}>Fechar</button>
      </>
    );
  } else if (falhouAbrir && materias === null) {
    conteudo = (
      <>
        <p className="mensagem erro" role="alert">{FALHA_ABRIR}</p>
        <button type="button" onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</button>
        <button type="button" className="secundario" onClick={aoFechar}>Cancelar</button>
      </>
    );
  } else if (materias === null) {
    conteudo = null; // ainda carregando
  } else if (materias.length === 0) {
    conteudo = (
      <>
        <p>Você ainda não cadastrou nenhuma matéria. <Link href="/materias">Ir para matérias</Link></p>
        <button type="button" className="secundario" onClick={aoFechar}>Cancelar</button>
      </>
    );
  } else {
    conteudo = (
      <form className="form form-registro" onSubmit={salvar} noValidate>
        <fieldset className="grupo-registro">
          <legend>Em que você estudou?</legend>
          {materias.map((m) => (
            <label key={m.id} className="opcao-registro">
              <input type="radio" name="materia" value={m.id} checked={materia === String(m.id)} onChange={() => trocarMateria(String(m.id))} />
              <CorMateria cor={m.cor} />
              <span>{m.nome}</span>
            </label>
          ))}
        </fieldset>

        <label htmlFor="registro-tempo">Quanto tempo?</label>
        <div className="tempo-registro">
          <input
            id="registro-tempo" type="text" inputMode="numeric" autoComplete="off" ref={campoTempo}
            value={tempo} onChange={(e) => setTempo(e.target.value)}
            aria-invalid={erroTempo ? true : undefined}
            aria-describedby={erroTempo ? "erro-registro-tempo" : undefined}
          />
          <span aria-hidden="true">min</span>
        </div>
        <div className="atalhos-tempo">
          {ATALHOS.map((a) => (
            <button key={a.texto} type="button" className="secundario" onClick={() => setTempo(String(a.minutos))}>{a.texto}</button>
          ))}
        </div>
        {erroTempo && <p id="erro-registro-tempo" className="mensagem erro" role="alert">{erro.texto}</p>}

        <fieldset className="grupo-registro" aria-describedby={erroDia ? "erro-registro-dia" : undefined}>
          <legend>Quando?</legend>
          {[["hoje", "Hoje"], ["ontem", "Ontem"], ["outro", "Outro dia"]].map(([id, nome]) => (
            <label key={id} className="opcao-registro">
              <input type="radio" name="dia" value={id} checked={dia === id} onChange={() => setDia(id)} />
              <span>{nome}</span>
            </label>
          ))}
          {dia === "outro" && (
            <input
              type="date" aria-label="Outro dia" ref={campoDia}
              min={dataLocal(6)} max={dataLocal(0)} value={outroDia} onChange={(e) => setOutroDia(e.target.value)}
              aria-invalid={erroDia ? true : undefined}
              aria-describedby={erroDia ? "erro-registro-dia" : undefined}
            />
          )}
        </fieldset>
        {erroDia && <p id="erro-registro-dia" className="mensagem erro" role="alert">{erro.texto}</p>}

        <fieldset className="grupo-registro">
          <legend>Concluiu alguma tarefa desta matéria?</legend>
          <label className="opcao-registro">
            <input type="radio" name="tarefa" value="" checked={tarefa === ""} onChange={() => setTarefa("")} />
            <span>Nenhuma</span>
          </label>
          {tarefasAbertas.map((t) => (
            <label key={t.id} className="opcao-registro">
              <input type="radio" name="tarefa" value={t.id} checked={tarefa === String(t.id)} onChange={() => setTarefa(String(t.id))} />
              <span>{t.descricao}</span>
            </label>
          ))}
        </fieldset>

        {erro && erro.campo === "geral" && <p className="mensagem erro" role="alert">{erro.texto}</p>}

        <button type="submit" disabled={enviando}>{enviando ? "Salvando..." : "Salvar registro"}</button>
        <button type="button" className="secundario" onClick={aoFechar} disabled={enviando}>Cancelar</button>
      </form>
    );
  }

  return (
    <dialog
      ref={janela} className="janela-registro" aria-labelledby="titulo-registro"
      onCancel={(e) => { e.preventDefault(); if (!enviando) aoFechar(); }}
      onKeyDown={teclado}
    >
      <h2 id="titulo-registro">Registrar estudo</h2>
      {conteudo}
    </dialog>
  );
}
