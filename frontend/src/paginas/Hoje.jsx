import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, CircleAlert, CircleCheck, Clock, Coffee, Flame, Hourglass, PartyPopper, Plus, Target } from "lucide-react";
import CorMateria from "../componentes/CorMateria.jsx";
import RegistrarEstudo from "../componentes/RegistrarEstudo.jsx";
import TempoLivre from "../componentes/TempoLivre.jsx";
import TelaVazia from "../componentes/TelaVazia.jsx";
import BarraProgresso from "../componentes/BarraProgresso.jsx";
import AvisoSalvo from "../componentes/AvisoSalvo.jsx";
import { Button } from "@/componentes/ui/button";
import { Card, CardTitle } from "@/componentes/ui/card";
import { ir } from "../navegacao.jsx";
import { lerHoje, listarMetas, listarRegistros, marcarMeta } from "../api.js";
import { formatarMinutos } from "../tempo.js";

// Textos do briefing 6.5, 6.8 e 6.9
const FALHA_ABRIR = "Não foi possível carregar seu plano. Tente de novo.";
const ESTUDO_SALVO = "Estudo registrado. Boa!";
const TEMPO_SALVO = "Tempo livre salvo.";
// Textos do 6.7, para marcar tarefa
const META_SALVA = "Meta salva.";
const FALHA_SALVAR = "Não foi possível salvar. Tente de novo.";
const NAO_ENCONTRADO = "Não encontramos este item.";

// Estados sem plano: texto e botão. acao: "materias" | "metas" | "tempo" | "registrar" | null
const ESTADOS = {
  sem_materias: { texto: "Comece cadastrando o que você estuda.", botao: "Cadastrar matéria", acao: "materias", icone: BookOpen },
  sem_metas: { texto: "Defina suas metas da semana para montar o plano.", botao: "Criar meta", acao: "metas", icone: Target },
  sem_tempo_livre: { texto: "Diga quanto tempo você tem para estudar em cada dia.", botao: "Informar tempo livre", acao: "tempo", icone: Clock },
  folga: { texto: "Hoje é dia de folga. Descanse, ou registre um estudo extra.", botao: "Registrar estudo", acao: "registrar", icone: Coffee },
  tempo_usado: { texto: "Você já usou o tempo de hoje. Bom trabalho!", botao: null, acao: null, parabens: true },
  todas_cumpridas: { texto: "Todas as metas da semana estão cumpridas. Mandou bem!", botao: null, acao: null, parabens: true },
};

// Só a primeira palavra do nome: "ANA PAULA" -> "Ana"
function primeiroNome(nome) {
  const [primeiro = ""] = nome.trim().split(/\s+/);
  return primeiro.charAt(0).toLocaleUpperCase("pt-BR") + primeiro.slice(1).toLocaleLowerCase("pt-BR");
}

// "2026-12-16" (vem da API) -> "Quarta, 16 de dezembro". Meio-dia: o fuso não muda o dia.
function dataPorExtenso(hoje) {
  const d = new Date(hoje + "T12:00:00");
  const semana = d.toLocaleDateString("pt-BR", { weekday: "long" }).replace("-feira", "");
  const mes = d.toLocaleDateString("pt-BR", { month: "long" });
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)}, ${d.getDate()} de ${mes}`;
}

// Um dos 4 cartões pequenos da faixa
function Indicador({ icone: Icone, cor, titulo, numero }) {
  return (
    <li className="min-w-0 rounded-2xl border border-solid border-borda bg-cartao p-3 shadow-sm lg:p-4">
      <p className="m-0 flex items-center gap-2 text-[13px] font-semibold text-secundario">
        <Icone className={"size-5 shrink-0 " + cor} aria-hidden="true" />
        {titulo}
      </p>
      <p className="m-0 mt-2 text-[22px] font-bold leading-tight lg:text-2xl">{numero}</p>
    </li>
  );
}

// Uma meta de tempo do cartão "Metas desta semana"
function MetaDeTempo({ meta }) {
  const texto = `${formatarMinutos(meta.feito_min)} de ${formatarMinutos(meta.alvo_min)}`;
  const porcento = Math.min(100, Math.floor((meta.feito_min * 100) / meta.alvo_min));
  return (
    <li>
      <div className="flex items-center gap-2">
        <CorMateria cor={meta.materia_cor} />
        <span className="min-w-0 flex-1 font-medium">{meta.materia_nome}</span>
        <span className="shrink-0 font-bold">{porcento}%</span>
      </div>
      <p className="m-0 mb-1.5 mt-0.5 text-sm text-secundario">{texto}</p>
      <BarraProgresso feito={meta.feito_min} alvo={meta.alvo_min} texto={texto} nome={`Progresso de ${meta.materia_nome}`} />
    </li>
  );
}

// Uma tarefa com caixa de marcar
function Tarefa({ meta, aoMarcar }) {
  return (
    <li>
      <label className="m-0 flex min-h-11 cursor-pointer items-center gap-3">
        <span className="relative flex size-6 shrink-0">
          <input
            type="checkbox" checked={meta.concluida} onChange={() => aoMarcar(meta)}
            className="peer m-0 size-6 cursor-pointer appearance-none rounded-md border-2 border-solid border-secundario checked:border-verde"
          />
          <Check className="pointer-events-none absolute inset-0 m-auto hidden size-4 text-verde-texto peer-checked:block" strokeWidth={3.5} aria-hidden="true" />
        </span>
        <CorMateria cor={meta.materia_cor} />
        <span className={"min-w-0 flex-1 font-medium " + (meta.concluida ? "text-secundario line-through" : "")}>
          {meta.descricao} ({meta.materia_nome})
        </span>
      </label>
    </li>
  );
}

const LISTA = "m-0 mt-3 flex list-none flex-col gap-3 p-0";

export default function Hoje() {
  const [dados, setDados] = useState(null); // resposta de /api/hoje; null = carregando
  const [metas, setMetas] = useState([]);
  const [registros, setRegistros] = useState([]);
  const marcando = useRef(false); // uma tarefa por vez
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [registrando, setRegistrando] = useState(null); // null = fechada; {} = vazia; { materiaId, minutos } = de um bloco
  const [informandoTempo, setInformandoTempo] = useState(false);
  const [aviso, setAviso] = useState(""); // aviso de salvo

  async function carregar() {
    const [r, rm, rr] = await Promise.all([lerHoje(), listarMetas(), listarRegistros()]);
    if (r.estado === "ok" && rm.estado === "ok" && rr.estado === "ok") {
      setRegistros(rr.lista);
      setDados(r.dados);
      setMetas(rm.dados.metas);
      setFalhouAbrir(false);
    } else if (dados === null) {
      setFalhouAbrir(true); // se já havia plano na tela, ele continua
    }
  }

  useEffect(() => {
    carregar();
  }, []);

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

  const especial = ESTADOS[dados.estado]; // undefined quando o estado é "plano"
  // Sem matéria não há o que registrar; na folga o botão já está no cartão do plano
  const botaoGeral = dados.estado !== "sem_materias" && dados.estado !== "folga";

  const tarefas = metas.filter((m) => m.tipo === "tarefa");
  const metasDeTempo = metas.filter((m) => m.tipo === "tempo");
  const feitas = metas.filter((m) => m.concluida).length;

  // Quanto já foi estudado hoje de uma matéria
  const feitoHoje = (materiaId) =>
    registros.filter((r) => r.dia === dados.hoje && r.materia_id === materiaId).reduce((soma, r) => soma + r.minutos, 0);

  async function marcar(meta) {
    if (marcando.current) return;
    marcando.current = true;
    const r = await marcarMeta(meta.id, !meta.concluida);
    if (r.estado === "ok") {
      setMetas((atuais) => atuais.map((m) => (m.id === meta.id ? r.meta : m)));
      setAviso(META_SALVA);
      await carregar();
    } else if (r.estado === "nao_encontrado") {
      setAviso(NAO_ENCONTRADO);
      await carregar();
    } else {
      setAviso(FALHA_SALVAR);
    }
    marcando.current = false;
  }

  function clicarEstado() {
    if (especial.acao === "materias") ir("/materias");
    else if (especial.acao === "metas") ir("/metas");
    else if (especial.acao === "tempo") setInformandoTempo(true);
    else if (especial.acao === "registrar") setRegistrando({});
  }

  return (
    <>
      {/* Topo: saudação e botão na mesma linha; a data embaixo */}
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 lg:mb-6">
        <h1 className="m-0 break-words text-2xl font-bold lg:text-[28px]">Oi, {primeiroNome(dados.nome)}!</h1>
        {botaoGeral && (
          <Button onClick={() => setRegistrando({})}>
            <Plus aria-hidden="true" />
            Registrar estudo
          </Button>
        )}
        <p className="col-span-2 m-0 text-secundario">{dataPorExtenso(dados.hoje)}</p>
      </div>

      {/* No celular: plano, indicadores, tarefas e metas. No computador: faixa e duas colunas */}
      <div className="flex flex-col gap-4 lg:gap-6">
        <ul className="order-2 m-0 grid list-none grid-cols-2 gap-3 p-0 lg:order-1 lg:grid-cols-4 lg:gap-4">
          <Indicador icone={Flame} cor="text-laranja" titulo="Sequência" numero={dados.sequencia === 1 ? "1 dia" : `${dados.sequencia} dias`} />
          <Indicador icone={Clock} cor="text-link" titulo="Nesta semana" numero={formatarMinutos(dados.semana_min ?? 0)} />
          <Indicador icone={CircleCheck} cor="text-verde" titulo="Metas concluídas" numero={metas.length === 0 ? "Nenhuma meta" : `${feitas} de ${metas.length}`} />
          <Indicador icone={Hourglass} cor="text-link" titulo="Livre hoje" numero={dados.livre_hoje === null ? "Não informado" : formatarMinutos(dados.livre_hoje)} />
        </ul>

        <div className="contents lg:order-2 lg:grid lg:grid-cols-[3fr_2fr] lg:gap-6">
          <Card className="order-1 border-2 border-roxo/50 p-4 shadow-lg lg:p-6" aria-labelledby="hoje-plano">
            <CardTitle id="hoje-plano" className="text-xl font-bold">Seu plano de hoje</CardTitle>
            {dados.livre_hoje !== null && (
              <p className="m-0 mt-1 text-secundario">Você tem {formatarMinutos(dados.livre_hoje)} livres hoje.</p>
            )}

            {especial?.parabens ? (
              <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border-2 border-solid border-verde px-4 py-6 text-center">
                <PartyPopper className="size-12 text-verde" aria-hidden="true" />
                <p className="m-0 text-lg font-bold">{especial.texto}</p>
              </div>
            ) : especial ? (
              <div className="mt-3">
                <TelaVazia icone={especial.icone} texto={especial.texto}>
                  {especial.botao && !informandoTempo && <Button onClick={clicarEstado}>{especial.botao}</Button>}
                </TelaVazia>
              </div>
            ) : (
              dados.blocos.length > 0 && (
                <ul className={LISTA}>
                  {dados.blocos.map((b) => {
                    const texto = `${b.materia_nome}: ${formatarMinutos(b.minutos)}`;
                    const feito = feitoHoje(b.materia_id);
                    const total = feito + b.minutos;
                    const progresso = `${formatarMinutos(feito)} de ${formatarMinutos(total)} hoje`;
                    return (
                      <li key={b.meta_id} className="rounded-xl border border-solid border-borda p-3 lg:p-4">
                        <div className="flex items-center gap-2 lg:gap-3">
                          <CorMateria cor={b.materia_cor} />
                          <strong className="min-w-0 flex-1 font-semibold">
                            {b.materia_nome}: <span className="whitespace-nowrap">{formatarMinutos(b.minutos)}</span>
                          </strong>
                          <Button variante="contorno" className="px-2 text-sm lg:px-4 lg:text-base" onClick={() => setRegistrando({ materiaId: b.materia_id, minutos: b.minutos })}>
                            Registrar<span className="so-leitor"> {texto}</span>
                          </Button>
                        </div>
                        <div className="mt-2">
                          <BarraProgresso feito={feito} alvo={total} texto={progresso} nome={`Hoje em ${b.materia_nome}`} />
                          <p className="m-0 mt-1 text-sm text-secundario">{progresso}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )
            )}

            {informandoTempo && (
              <div className="mt-4">
                <TempoLivre aoSalvar={() => { setInformandoTempo(false); setAviso(TEMPO_SALVO); carregar(); }} />
              </div>
            )}
          </Card>

          {/* Coluna da direita: o cartão de metas estica até a altura do plano */}
          <div className="contents lg:order-2 lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
            {tarefas.length > 0 && (
              <Card className="order-3" aria-labelledby="hoje-tarefas">
                <CardTitle id="hoje-tarefas">Tarefas da semana</CardTitle>
                <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                  {tarefas.map((m) => <Tarefa key={m.id} meta={m} aoMarcar={marcar} />)}
                </ul>
              </Card>
            )}

            <Card className="order-4 lg:flex-1" aria-labelledby="hoje-metas">
              <CardTitle id="hoje-metas">Metas desta semana</CardTitle>
              {metasDeTempo.length > 0 ? (
                <ul className="m-0 mt-3 flex list-none flex-col gap-4 p-0">
                  {metasDeTempo.map((m) => <MetaDeTempo key={m.id} meta={m} />)}
                </ul>
              ) : (
                <div className="mt-3">
                  <TelaVazia
                    icone={Target}
                    texto={metas.length === 0 ? "Você ainda não tem metas nesta semana." : "Suas metas desta semana são tarefas. Veja ao lado."}
                  />
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>

      {registrando && (
        <RegistrarEstudo
          materiaId={registrando.materiaId}
          minutos={registrando.minutos}
          aoFechar={() => setRegistrando(null)}
          // Fecha a janela, avisa e atualiza os cartões sem recarregar a página
          aoSalvar={() => { setRegistrando(null); setAviso(ESTUDO_SALVO); carregar(); }}
        />
      )}
      <AvisoSalvo texto={aviso} aoSumir={() => setAviso("")} />
    </>
  );
}
