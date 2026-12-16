import { useEffect, useRef, useState } from "react";
import CorMateria from "./CorMateria.jsx";
import { Link } from "../navegacao.jsx";
import { criarRegistro, listarMaterias, listarMetas } from "../api.js";
import { Button } from "@/componentes/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/componentes/ui/dialog";
import { Input } from "@/componentes/ui/input";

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

const GRUPO = "m-0 min-w-0 border-0 p-0";
const ROTULO = "mb-1.5 p-0 text-[15px] font-semibold";
const FOCO = "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-link";
const MARCADO = "has-[:checked]:border-link has-[:checked]:bg-ativo has-[:checked]:font-semibold";
const CHIP = `relative m-0 flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-solid border-borda px-4 ${MARCADO} ${FOCO}`;
const PARTE = `relative m-0 flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-solid border-transparent text-center ${MARCADO} ${FOCO}`;

// Opção de um grupo (radio de verdade: setas e leitor de tela funcionam sozinhos).
// O círculo some; quem mostra a escolha é a borda e o fundo do rótulo.
function Opcao({ className, children, ...resto }) {
  return (
    <label className={className}>
      <input type="radio" className="absolute m-0 size-px opacity-0" {...resto} />
      {children}
    </label>
  );
}

// Data local do navegador no formato AAAA-MM-DD, voltando "diasAtras" dias
function dataLocal(diasAtras) {
  const d = new Date();
  d.setDate(d.getDate() - diasAtras);
  const dois = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

// Janela para registrar estudo.
// Props: materiaId e minutos (opcionais, já preenchidos), aoFechar, aoSalvar(registro).
// Depois de salvar, quem abriu a janela fecha e mostra o aviso de salvo.
export default function RegistrarEstudo({ materiaId, minutos, aoFechar, aoSalvar }) {
  const [materias, setMaterias] = useState(null); // null = carregando
  const [metas, setMetas] = useState([]);
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [materia, setMateria] = useState(materiaId ? String(materiaId) : "");
  const [tempo, setTempo] = useState(minutos ? String(minutos) : "");
  const [atalho, setAtalho] = useState(null); // atalho marcado; digitar no campo desmarca
  const [dia, setDia] = useState("hoje"); // hoje | ontem | outro
  const [outroDia, setOutroDia] = useState("");
  const [tarefa, setTarefa] = useState(""); // "" = Nenhuma
  const [erro, setErro] = useState(null); // { campo: "tempo" | "dia" | "geral", texto }
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const janela = useRef(null);
  const campoTempo = useRef(null);
  const campoDia = useRef(null);

  // Quem abriu a janela: o foco volta para lá quando ela fecha
  const quemAbriu = useRef(document.activeElement);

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
      aoSalvar(r.registro);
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
  if (falhouAbrir && materias === null) {
    conteudo = (
      <>
        <p className="mensagem erro" role="alert">{FALHA_ABRIR}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</Button>
          <Button variante="contorno" onClick={aoFechar}>Cancelar</Button>
        </div>
      </>
    );
  } else if (materias === null) {
    conteudo = null; // ainda carregando
  } else if (materias.length === 0) {
    conteudo = (
      <>
        <p>Você ainda não cadastrou nenhuma matéria. <Link className="text-link" href="/materias">Ir para matérias</Link></p>
        <Button variante="contorno" onClick={aoFechar}>Cancelar</Button>
      </>
    );
  } else {
    conteudo = (
      <form className="flex flex-1 flex-col gap-3" onSubmit={salvar} noValidate>
        <fieldset className={GRUPO}>
          <legend className={ROTULO}>Em que você estudou?</legend>
          <div className="flex flex-wrap gap-2">
            {materias.map((m) => (
              <Opcao key={m.id} className={CHIP} name="materia" value={m.id} checked={materia === String(m.id)} onChange={() => trocarMateria(String(m.id))}>
                <CorMateria cor={m.cor} />
                <span>{m.nome}</span>
              </Opcao>
            ))}
          </div>
        </fieldset>

        <div>
          <label className={"block " + ROTULO} htmlFor="registro-tempo">Quanto tempo?</label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="w-20" id="registro-tempo" type="text" inputMode="numeric" autoComplete="off" ref={campoTempo}
              value={tempo} onChange={(e) => { setTempo(e.target.value); setAtalho(null); }}
              aria-invalid={erroTempo ? true : undefined}
              aria-describedby={erroTempo ? "erro-registro-tempo" : undefined}
            />
            <span aria-hidden="true">min</span>
            <div className="flex flex-wrap gap-2">
              {ATALHOS.map((a) => (
                <Button
                  key={a.texto} variante="contorno" className="px-3 aria-pressed:border-link aria-pressed:bg-ativo"
                  aria-pressed={atalho === a.minutos}
                  onClick={() => { setTempo(String(a.minutos)); setAtalho(a.minutos); }}
                >
                  {a.texto}
                </Button>
              ))}
            </div>
          </div>
        </div>
        {erroTempo && <p id="erro-registro-tempo" className="mensagem erro" role="alert">{erro.texto}</p>}

        <fieldset className={GRUPO} aria-describedby={erroDia ? "erro-registro-dia" : undefined}>
          <legend className={ROTULO}>Quando?</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-solid border-borda p-1">
            {[["hoje", "Hoje"], ["ontem", "Ontem"], ["outro", "Outro dia"]].map(([id, nome]) => (
              <Opcao key={id} className={PARTE} name="dia" value={id} checked={dia === id} onChange={() => setDia(id)}>
                <span>{nome}</span>
              </Opcao>
            ))}
          </div>
          {dia === "outro" && (
            <Input
              className="mt-2 w-full" type="date" aria-label="Outro dia" ref={campoDia}
              min={dataLocal(6)} max={dataLocal(0)} value={outroDia} onChange={(e) => setOutroDia(e.target.value)}
              aria-invalid={erroDia ? true : undefined}
              aria-describedby={erroDia ? "erro-registro-dia" : undefined}
            />
          )}
        </fieldset>
        {erroDia && <p id="erro-registro-dia" className="mensagem erro" role="alert">{erro.texto}</p>}

        <fieldset className={GRUPO}>
          <legend className={ROTULO}>Concluiu alguma tarefa desta matéria?</legend>
          <div className="flex flex-wrap gap-2">
            <Opcao className={CHIP} name="tarefa" value="" checked={tarefa === ""} onChange={() => setTarefa("")}>
              <span>Nenhuma</span>
            </Opcao>
            {tarefasAbertas.map((t) => (
              <Opcao key={t.id} className={CHIP} name="tarefa" value={t.id} checked={tarefa === String(t.id)} onChange={() => setTarefa(String(t.id))}>
                <span>{t.descricao}</span>
              </Opcao>
            ))}
          </div>
        </fieldset>

        {erro && erro.campo === "geral" && <p className="mensagem erro" role="alert">{erro.texto}</p>}

        {/* Sempre à vista: gruda embaixo quando a janela precisa rolar */}
        <div className="sticky bottom-0 mt-auto flex flex-wrap gap-2 border-0 border-t border-solid border-borda bg-cartao py-3">
          <Button type="submit" className="flex-1" disabled={enviando}>{enviando ? "Salvando..." : "Salvar registro"}</Button>
          <Button variante="contorno" onClick={aoFechar} disabled={enviando}>Cancelar</Button>
        </div>
      </form>
    );
  }

  return (
    <Dialog open onOpenChange={(aberta) => { if (!aberta && !enviando) aoFechar(); }}>
      <DialogContent
        ref={janela}
        // No celular ocupa a tela; no computador cabe sem rolar
        className="flex max-w-[560px] flex-col pb-2 lg:pb-3 max-sm:inset-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:border-0"
        onInteractOutside={(e) => e.preventDefault()} // clicar fora não fecha
        onCloseAutoFocus={(e) => { e.preventDefault(); quemAbriu.current?.focus(); }}
      >
        <DialogTitle>Registrar estudo</DialogTitle>
        {conteudo}
      </DialogContent>
    </Dialog>
  );
}
