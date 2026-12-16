import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, CircleAlert, CircleCheck, Pencil, Plus, Repeat, Target, Trash2 } from "lucide-react";
import AvisoSalvo from "../componentes/AvisoSalvo.jsx";
import BarraProgresso from "../componentes/BarraProgresso.jsx";
import Opcao, { CHIP, GRUPO, PARTE, ROTULO } from "../componentes/Opcao.jsx";
import TelaVazia from "../componentes/TelaVazia.jsx";
import { Button } from "@/componentes/ui/button";
import { Card } from "@/componentes/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/componentes/ui/dialog";
import { Input } from "@/componentes/ui/input";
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

// Etiqueta do estado da meta: "Cumprida"/"Concluída" (6.7) ou "A fazer".
// Meta de tempo ainda não cumprida fica sem etiqueta: só "{feito} de {meta}" e a barra (6.7).
function Estado({ meta }) {
  if (!meta.concluida && meta.tipo === "tempo") return null;
  if (!meta.concluida) return <span className="shrink-0 rounded-full border border-solid border-borda px-2.5 py-0.5 text-[13px] font-semibold text-secundario">A fazer</span>;
  return (
    <span className="flex shrink-0 items-center gap-1 rounded-full border border-solid border-verde px-2.5 py-0.5 text-[13px] font-semibold text-verde-texto">
      <CircleCheck className="size-4" aria-hidden="true" />
      {meta.tipo === "tempo" ? "Cumprida" : "Concluída"}
    </span>
  );
}

// Uma meta da lista: de tempo (com barra) ou de tarefa (com caixa de marcar)
function CartaoMeta({ meta, aoMarcar, aoEditar, aoApagar }) {
  const titulo = textoDaMeta(meta);
  const progresso = meta.tipo === "tempo" ? `${formatarMinutos(meta.feito_min)} de ${formatarMinutos(meta.alvo_min)}` : "";
  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-2xl border border-solid border-borda bg-cartao p-5 shadow-sm">
      {/* No celular a etiqueta fica em cima, e o texto usa a largura toda */}
      <div className="flex flex-col-reverse items-start gap-1 sm:flex-row sm:gap-3">
        {meta.tipo === "tempo" ? (
          <div className="flex min-h-11 w-full min-w-0 items-center gap-3 sm:flex-1">
            <CorMateria cor={meta.materia_cor} />
            <strong className="min-w-0 break-words font-semibold">{titulo}</strong>
          </div>
        ) : (
          <label className="m-0 flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-3 font-semibold sm:flex-1">
            <span className="relative flex size-6 shrink-0">
              <input
                type="checkbox" checked={meta.concluida} onChange={() => aoMarcar(meta)}
                className="peer m-0 size-6 cursor-pointer appearance-none rounded-md border-2 border-solid border-secundario checked:border-verde"
              />
              <Check className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-verde-texto peer-checked:block" strokeWidth={3.5} aria-hidden="true" />
            </span>
            <CorMateria cor={meta.materia_cor} />
            <span className={"min-w-0 break-words " + (meta.concluida ? "text-secundario line-through" : "")}>{titulo}</span>
          </label>
        )}
        <span className="flex items-center sm:min-h-11"><Estado meta={meta} /></span>
      </div>

      {meta.tipo === "tempo" && (
        <div>
          <p className="m-0 mb-1.5 text-sm text-secundario">{progresso}</p>
          <BarraProgresso feito={meta.feito_min} alvo={meta.alvo_min} texto={progresso} nome={`Progresso de ${meta.materia_nome}`} />
        </div>
      )}

      <div className="mt-auto flex flex-wrap justify-end gap-2">
        <Button variante="contorno" onClick={() => aoEditar(meta)}>
          <Pencil aria-hidden="true" />
          Editar<span className="so-leitor"> {titulo}</span>
        </Button>
        <Button variante="discreto" onClick={() => aoApagar(meta)}>
          <Trash2 aria-hidden="true" />
          Apagar<span className="so-leitor"> {titulo}</span>
        </Button>
      </div>
    </li>
  );
}

export default function Metas() {
  const [semana, setSemana] = useState(null); // { semana_inicio, semana_fim }; null = carregando
  const [metas, setMetas] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [form, setForm] = useState(null); // null = fechado; senão { id, materia_id, tipo, horas, minutos, descricao }
  const [erroForm, setErroForm] = useState(null); // { campo: "tempo" | "tarefa" | "geral", texto }
  const [apagando, setApagando] = useState(null); // meta que espera confirmação
  const [aviso, setAviso] = useState(""); // problema ou recado, fica na tela
  const [salvou, setSalvou] = useState(""); // aviso de salvo (7.9), some sozinho
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const campoTempo = useRef(null);
  const campoTarefa = useRef(null);
  const botaoNova = useRef(null);
  const quemAbriu = useRef(null); // o foco volta para lá quando a janela fecha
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

  // Limpa os avisos e guarda o botão que abriu a janela
  function preparar() {
    quemAbriu.current = document.activeElement;
    setAviso("");
    setSalvou("");
  }

  // O botão que abriu pode ter sumido (tela vazia, meta apagada): aí o foco vai para "Nova meta"
  function devolverFoco(evento) {
    evento.preventDefault();
    const alvo = quemAbriu.current?.isConnected ? quemAbriu.current : botaoNova.current;
    alvo?.focus();
  }

  function abrirForm(meta) {
    preparar();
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
      setSalvou("Meta salva.");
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
    setSalvou("");
    const r = await marcarMeta(meta.id, !meta.concluida);
    jaEnviando.current = false;
    if (r.estado === "ok") {
      setMetas(metas.map((m) => (m.id === meta.id ? r.meta : m)));
      setSalvou("Meta salva.");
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
    setSalvou("");
    const r = await repetirMetas();
    if (r === "ok") {
      await carregar();
      setSalvou("Metas da semana passada copiadas.");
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
      // A meta saiu da lista junto com o botão que abriu a janela
      setTimeout(() => botaoNova.current?.focus(), 0);
    } else if (r === "nao_encontrado") {
      await carregar();
      setAviso(NAO_ENCONTRADO);
    } else {
      setAviso(FALHA_SALVAR); // o briefing não tem texto próprio para falha ao apagar
    }
  }

  if (falhouAbrir && semana === null) {
    return (
      <Card>
        <TelaVazia icone={CircleAlert} texto={FALHA_ABRIR} role="alert">
          <Button onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</Button>
        </TelaVazia>
      </Card>
    );
  }
  if (semana === null) return null; // ainda carregando: nada de dados antes da hora

  const erroTempo = erroForm && erroForm.campo === "tempo";
  const erroTarefa = erroForm && erroForm.campo === "tarefa";
  const vazia = metas.length === 0;

  // Os mesmos dois botões aparecem no topo ou, sem metas, dentro da tela vazia
  const botoes = (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
      <Button ref={botaoNova} onClick={() => abrirForm(null)}>
        <Plus aria-hidden="true" />
        Nova meta
      </Button>
      <Button variante="contorno" onClick={repetir} disabled={enviando}>
        <Repeat aria-hidden="true" />
        Repetir metas da semana passada
      </Button>
    </div>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 lg:mb-6">
        <div>
          <h1 className="m-0 text-2xl font-bold lg:text-[28px]">Metas da semana</h1>
          <p className="m-0 mt-1 text-secundario">Semana de {diaMes(semana.semana_inicio)} a {diaMes(semana.semana_fim)}</p>
        </div>
        {materias.length > 0 && !vazia && botoes}
      </div>

      <div aria-live="polite">
        {aviso && <p className={"mensagem mb-4 mt-0" + (aviso === FALHA_SALVAR ? " erro" : "")}>{aviso}</p>}
      </div>

      {materias.length === 0 ? (
        <Card>
          <TelaVazia icone={BookOpen} texto="Cadastre uma matéria antes de criar metas.">
            <Button asChild><Link href="/materias">Ir para matérias</Link></Button>
          </TelaVazia>
        </Card>
      ) : vazia ? (
        <Card>
          <TelaVazia icone={Target} texto="Nenhuma meta para esta semana ainda.">{botoes}</TelaVazia>
        </Card>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 lg:grid-cols-2">
          {metas.map((m) => (
            <CartaoMeta
              key={m.id} meta={m} aoMarcar={alternar} aoEditar={abrirForm}
              aoApagar={(meta) => { preparar(); setApagando(meta); }}
            />
          ))}
        </ul>
      )}

      {form && (
        <Dialog open onOpenChange={(aberta) => { if (!aberta && !enviando) fecharForm(); }}>
          <DialogContent
            onInteractOutside={(e) => e.preventDefault()} // clicar fora não fecha
            onCloseAutoFocus={devolverFoco}
          >
            <DialogTitle>{form.id ? "Editar meta" : "Nova meta"}</DialogTitle>
            <form className="flex flex-col gap-3" onSubmit={salvar} noValidate>
              <fieldset className={GRUPO}>
                <legend className={ROTULO}>Matéria ou curso</legend>
                <div className="flex flex-wrap gap-2">
                  {materias.map((m) => (
                    <Opcao key={m.id} className={CHIP} name="meta-materia" value={m.id} checked={form.materia_id === String(m.id)} onChange={() => mudar("materia_id", String(m.id))}>
                      <CorMateria cor={m.cor} />
                      <span className="min-w-0 break-words">{m.nome}</span>
                    </Opcao>
                  ))}
                </div>
              </fieldset>

              <fieldset className={GRUPO}>
                <legend className={ROTULO}>Tipo de meta</legend>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-solid border-borda p-1">
                  {[["tempo", "Tempo de estudo"], ["tarefa", "Tarefa"]].map(([id, nome]) => (
                    <Opcao key={id} className={PARTE} name="meta-tipo" value={id} checked={form.tipo === id} onChange={() => { setErroForm(null); mudar("tipo", id); }}>
                      <span>{nome}</span>
                    </Opcao>
                  ))}
                </div>
              </fieldset>

              {form.tipo === "tempo" ? (
                <fieldset className={GRUPO}>
                  <legend className={ROTULO}>Quanto tempo na semana?</legend>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="m-0 mb-1 block text-sm font-medium" htmlFor="meta-horas">Horas</label>
                      <Input
                        className="box-border w-full" id="meta-horas" type="number" min="0" inputMode="numeric"
                        ref={campoTempo} value={form.horas} onChange={(e) => mudar("horas", e.target.value)}
                        aria-invalid={erroTempo ? true : undefined}
                        aria-describedby={erroTempo ? "erro-meta-tempo" : undefined}
                      />
                    </div>
                    <div>
                      <label className="m-0 mb-1 block text-sm font-medium" htmlFor="meta-minutos">Minutos</label>
                      <Input
                        className="box-border w-full" id="meta-minutos" type="number" min="0" inputMode="numeric"
                        value={form.minutos} onChange={(e) => mudar("minutos", e.target.value)}
                        aria-invalid={erroTempo ? true : undefined}
                        aria-describedby={erroTempo ? "erro-meta-tempo" : undefined}
                      />
                    </div>
                  </div>
                  {erroTempo && <p id="erro-meta-tempo" className="mensagem erro" role="alert">{erroForm.texto}</p>}
                </fieldset>
              ) : (
                <div>
                  <label className={"block " + ROTULO} htmlFor="meta-tarefa">O que você quer concluir?</label>
                  <Input
                    className="box-border w-full" id="meta-tarefa" type="text" placeholder="Terminar o módulo 3"
                    ref={campoTarefa} value={form.descricao} onChange={(e) => mudar("descricao", e.target.value)}
                    aria-invalid={erroTarefa ? true : undefined}
                    aria-describedby={erroTarefa ? "erro-meta-tarefa" : undefined}
                  />
                  {erroTarefa && <p id="erro-meta-tarefa" className="mensagem erro" role="alert">{erroForm.texto}</p>}
                </div>
              )}

              {erroForm && erroForm.campo === "geral" && <p className="mensagem erro" role="alert">{erroForm.texto}</p>}

              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="submit" className="flex-1" disabled={enviando}>Salvar</Button>
                <Button variante="contorno" onClick={fecharForm} disabled={enviando}>Cancelar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {apagando && (
        <Dialog open onOpenChange={(aberta) => { if (!aberta && !enviando) setApagando(null); }}>
          <DialogContent
            role="alertdialog"
            onInteractOutside={(e) => e.preventDefault()}
            // Na confirmação o foco começa em "Cancelar"
            onOpenAutoFocus={(e) => { e.preventDefault(); botaoCancelarApagar.current.focus(); }}
            onCloseAutoFocus={devolverFoco}
          >
            <DialogTitle className="text-lg">Apagar esta meta? Seus registros de estudo continuam salvos.</DialogTitle>
            <p className="m-0 mb-4 break-words text-secundario">{textoDaMeta(apagando)}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variante="contorno" ref={botaoCancelarApagar} onClick={() => setApagando(null)} disabled={enviando}>Cancelar</Button>
              <Button className="bg-[#DC2626] hover:bg-[#B91C1C]" onClick={apagar} disabled={enviando}>Sim, apagar</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <AvisoSalvo texto={salvou} aoSumir={() => setSalvou("")} />
    </>
  );
}
