import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Clock, Flame, Target, Trash2 } from "lucide-react";
import AvisoSalvo from "../componentes/AvisoSalvo.jsx";
import BarraProgresso from "../componentes/BarraProgresso.jsx";
import CorMateria from "../componentes/CorMateria.jsx";
import TelaVazia from "../componentes/TelaVazia.jsx";
import { Button } from "@/componentes/ui/button";
import { Card, CardTitle } from "@/componentes/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/componentes/ui/dialog";
import { apagarRegistro, lerProgresso } from "../api.js";
import { formatarMinutos } from "../tempo.js";

// Textos do briefing 6.10, 6.5 e 6.14
const FALHA_ABRIR = "Não foi possível carregar seu progresso. Tente de novo.";
const FALHA_SALVAR = "Não foi possível salvar. Tente de novo.";
const NAO_ENCONTRADO = "Não encontramos este item.";
const APAGOU = "Registro apagado."; // provisório: o 6.10 ainda não tem este texto

// "2026-12-14" -> "14/12" (mesmo formato do período na tela de metas)
function diaMes(data) {
  const [, mes, dia] = data.split("-");
  return `${dia}/${mes}`;
}

// Sequência (textos do briefing 6.5), com o número em destaque
function Sequencia({ dias }) {
  return (
    <p className="m-0 mt-3 flex items-center gap-3">
      <Flame className="size-9 shrink-0 text-laranja" aria-hidden="true" />
      {dias === 0 ? (
        <span>Estude hoje para começar uma sequência.</span>
      ) : (
        <span>
          <strong className="text-[32px] font-bold leading-none text-laranja-texto">{dias}</strong>{" "}
          {dias === 1 ? "dia seguido estudando" : "dias seguidos estudando"}
        </span>
      )}
    </p>
  );
}

// Uma meta: de tempo (com barra) ou de tarefa (com o estado)
function Meta({ meta }) {
  if (meta.tipo === "tarefa") {
    return (
      <li className="flex items-center gap-3">
        <CorMateria cor={meta.materia_cor} />
        <div className="min-w-0 flex-1 break-words">
          <p className="m-0 font-medium">{meta.descricao} ({meta.materia_nome})</p>
          <p className={"m-0 mt-0.5 flex items-center gap-1 text-sm font-semibold " + (meta.concluida ? "text-verde-texto" : "text-secundario")}>
            {meta.concluida && <CircleCheck className="size-4" aria-hidden="true" />}
            {meta.concluida ? "Concluída" : "A fazer"}
          </p>
        </div>
      </li>
    );
  }
  const texto = `${formatarMinutos(meta.feito_min)} de ${formatarMinutos(meta.alvo_min)}`;
  return (
    <li>
      <div className="flex items-center gap-3">
        <CorMateria cor={meta.materia_cor} />
        <strong className="min-w-0 flex-1 break-words font-semibold">{meta.materia_nome}</strong>
        {meta.feito_min >= meta.alvo_min && <CircleCheck className="size-5 shrink-0 text-verde" aria-hidden="true" />}
      </div>
      <p className="m-0 mb-1.5 mt-0.5 text-sm text-secundario">{texto}</p>
      <BarraProgresso feito={meta.feito_min} alvo={meta.alvo_min} texto={texto} nome={`Progresso de ${meta.materia_nome}`} />
    </li>
  );
}

export default function Progresso() {
  const [dados, setDados] = useState(null); // { metas, sequencia, registros }; null = carregando
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [apagando, setApagando] = useState(null); // registro que espera confirmação
  const [aviso, setAviso] = useState(""); // problema, fica na tela
  const [salvou, setSalvou] = useState(""); // aviso de salvo (7.9), some sozinho
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false);
  const botaoCancelar = useRef(null);
  const quemAbriu = useRef(null); // o foco volta para lá quando a janela fecha
  const tituloRegistros = useRef(null);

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

  function pedirConfirmacao(registro) {
    quemAbriu.current = document.activeElement;
    setAviso("");
    setSalvou("");
    setApagando(registro);
  }

  // O botão "Apagar" pode ter sumido junto com o registro: aí o foco vai para o título da lista
  function devolverFoco(evento) {
    evento.preventDefault();
    const alvo = quemAbriu.current?.isConnected ? quemAbriu.current : tituloRegistros.current;
    alvo?.focus();
  }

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
      setSalvou(APAGOU);
      setTimeout(() => tituloRegistros.current?.focus(), 0);
    } else if (r === "nao_encontrado") {
      await carregar();
      setAviso(NAO_ENCONTRADO);
    } else {
      setAviso(FALHA_SALVAR);
    }
  }

  if (falhouAbrir && dados === null) {
    return (
      <Card>
        <TelaVazia icone={CircleAlert} texto={FALHA_ABRIR} role="alert">
          <Button onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</Button>
        </TelaVazia>
      </Card>
    );
  }
  if (dados === null) return null; // ainda carregando

  return (
    <>
      <h1 className="m-0 mb-4 text-2xl font-bold lg:mb-6 lg:text-[28px]">Seu progresso</h1>

      <div aria-live="polite">
        {aviso && <p className={"mensagem mb-4 mt-0" + (aviso === FALHA_SALVAR ? " erro" : "")}>{aviso}</p>}
      </div>

      {/* No computador: metas à esquerda; sequência e registros à direita */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <Card aria-labelledby="titulo-metas">
          <CardTitle id="titulo-metas">Metas desta semana</CardTitle>
          {dados.metas.length === 0 ? (
            <div className="mt-3"><TelaVazia icone={Target} texto="Você ainda não tem metas nesta semana." /></div>
          ) : (
            <ul className="m-0 mt-3 flex list-none flex-col gap-4 p-0">
              {dados.metas.map((m) => <Meta key={m.id} meta={m} />)}
            </ul>
          )}
        </Card>

        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <Card aria-labelledby="titulo-sequencia">
            <CardTitle id="titulo-sequencia">Sequência</CardTitle>
            <Sequencia dias={dados.sequencia} />
          </Card>

          <Card aria-labelledby="titulo-registros">
            <CardTitle id="titulo-registros" ref={tituloRegistros} tabIndex={-1}>Estudos dos últimos 7 dias</CardTitle>
            {dados.registros.length === 0 ? (
              <div className="mt-3"><TelaVazia icone={Clock} texto="Nenhum estudo registrado nos últimos 7 dias." /></div>
            ) : (
              <ul className="m-0 mt-2 list-none p-0">
                {dados.registros.map((r) => {
                  const texto = `${diaMes(r.dia)}: ${formatarMinutos(r.minutos)} de ${r.materia_nome}`;
                  return (
                    <li key={r.id} className="flex items-center gap-3 border-0 border-b border-solid border-borda py-2 last:border-b-0">
                      <CorMateria cor={r.materia_cor} />
                      <span className="min-w-0 flex-1 break-words">{texto}</span>
                      <Button variante="discreto" className="px-2" onClick={() => pedirConfirmacao(r)}>
                        <Trash2 aria-hidden="true" />
                        Apagar<span className="so-leitor"> {texto}</span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {apagando && (
        <Dialog open onOpenChange={(aberta) => { if (!aberta && !enviando) setApagando(null); }}>
          <DialogContent
            role="alertdialog"
            onInteractOutside={(e) => e.preventDefault()}
            // Na confirmação o foco começa em "Cancelar"
            onOpenAutoFocus={(e) => { e.preventDefault(); botaoCancelar.current.focus(); }}
            onCloseAutoFocus={devolverFoco}
          >
            <DialogTitle className="text-lg">Apagar este registro? O progresso das metas volta atrás.</DialogTitle>
            <p className="m-0 mb-4 break-words text-secundario">
              {diaMes(apagando.dia)}: {formatarMinutos(apagando.minutos)} de {apagando.materia_nome}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variante="contorno" ref={botaoCancelar} onClick={() => setApagando(null)} disabled={enviando}>Cancelar</Button>
              <Button className="bg-[#DC2626] hover:bg-[#B91C1C]" onClick={apagar} disabled={enviando}>Sim, apagar</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <AvisoSalvo texto={salvou} aoSumir={() => setSalvou("")} />
    </>
  );
}
