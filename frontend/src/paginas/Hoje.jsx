import { useEffect, useState } from "react";
import { BookOpen, CircleAlert, CircleCheck, Clock, Coffee, Flame, Hourglass, Plus, Target, Trophy } from "lucide-react";
import CorMateria from "../componentes/CorMateria.jsx";
import RegistrarEstudo from "../componentes/RegistrarEstudo.jsx";
import TempoLivre from "../componentes/TempoLivre.jsx";
import TelaVazia from "../componentes/TelaVazia.jsx";
import BarraProgresso from "../componentes/BarraProgresso.jsx";
import AvisoSalvo from "../componentes/AvisoSalvo.jsx";
import { Button } from "@/componentes/ui/button";
import { Card, CardTitle } from "@/componentes/ui/card";
import { ir } from "../navegacao.jsx";
import { lerHoje, listarMetas } from "../api.js";
import { formatarMinutos } from "../tempo.js";

// Textos do briefing 6.5, 6.8 e 6.9
const FALHA_ABRIR = "Não foi possível carregar seu plano. Tente de novo.";
const ESTUDO_SALVO = "Estudo registrado. Boa!";
const TEMPO_SALVO = "Tempo livre salvo.";

// Estados sem plano: texto e botão. acao: "materias" | "metas" | "tempo" | "registrar" | null
const ESTADOS = {
  sem_materias: { texto: "Comece cadastrando o que você estuda.", botao: "Cadastrar matéria", acao: "materias", icone: BookOpen },
  sem_metas: { texto: "Defina suas metas da semana para montar o plano.", botao: "Criar meta", acao: "metas", icone: Target },
  sem_tempo_livre: { texto: "Diga quanto tempo você tem para estudar em cada dia.", botao: "Informar tempo livre", acao: "tempo", icone: Clock },
  folga: { texto: "Hoje é dia de folga. Descanse, ou registre um estudo extra.", botao: "Registrar estudo", acao: "registrar", icone: Coffee },
  tempo_usado: { texto: "Você já usou o tempo de hoje. Bom trabalho!", botao: null, acao: null, icone: Hourglass },
  todas_cumpridas: { texto: "Todas as metas da semana estão cumpridas. Mandou bem!", botao: null, acao: null, icone: Trophy },
};

// Texto da sequência
function textoSequencia(n) {
  if (n === 0) return "Estude hoje para começar uma sequência.";
  if (n === 1) return "1 dia seguido estudando";
  return `${n} dias seguidos estudando`;
}

// Só a primeira palavra do nome: "ANA PAULA" -> "Ana"
function primeiroNome(nome) {
  const [primeiro = ""] = nome.trim().split(/\s+/);
  return primeiro.charAt(0).toLocaleUpperCase("pt-BR") + primeiro.slice(1).toLocaleLowerCase("pt-BR");
}

// Uma linha do cartão "Metas desta semana"
function Meta({ meta }) {
  if (meta.tipo === "tempo") {
    const texto = `${formatarMinutos(meta.feito_min)} de ${formatarMinutos(meta.alvo_min)}`;
    return (
      <li>
        <div className="mb-1 flex items-center gap-2 font-medium">
          <CorMateria cor={meta.materia_cor} />
          <span className="min-w-0 flex-1">{meta.materia_nome}</span>
          {meta.concluida && <CircleCheck className="size-5 shrink-0 text-verde" aria-hidden="true" />}
        </div>
        <BarraProgresso feito={meta.feito_min} alvo={meta.alvo_min} texto={texto} nome={`Progresso de ${meta.materia_nome}`} />
      </li>
    );
  }
  return (
    <li className="flex items-center gap-2">
      <CorMateria cor={meta.materia_cor} />
      <span className="min-w-0 flex-1 font-medium">{meta.descricao} ({meta.materia_nome})</span>
      {meta.concluida ? (
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-verde-texto">
          <CircleCheck className="size-4" aria-hidden="true" />
          Concluída
        </span>
      ) : (
        <span className="shrink-0 text-sm text-secundario">A fazer</span>
      )}
    </li>
  );
}

const LISTA = "m-0 mt-3 flex list-none flex-col gap-3 p-0";
// No celular os cartões seguem a ordem do briefing 7.7; no computador, são duas colunas
const COLUNA = "contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6";

export default function Hoje() {
  const [dados, setDados] = useState(null); // resposta de /api/hoje; null = carregando
  const [metas, setMetas] = useState([]);
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [registrando, setRegistrando] = useState(null); // null = fechada; {} = vazia; { materiaId, minutos } = de um bloco
  const [informandoTempo, setInformandoTempo] = useState(false);
  const [aviso, setAviso] = useState(""); // aviso de salvo

  async function carregar() {
    const [r, rm] = await Promise.all([lerHoje(), listarMetas()]);
    if (r.estado === "ok" && rm.estado === "ok") {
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
  const semana = dados.semana_min ?? 0;
  // Sem matéria não há o que registrar; na folga o botão já está no cartão do plano
  const botaoGeral = dados.estado !== "sem_materias" && dados.estado !== "folga";

  function clicarEstado() {
    if (especial.acao === "materias") ir("/materias");
    else if (especial.acao === "metas") ir("/metas");
    else if (especial.acao === "tempo") setInformandoTempo(true);
    else if (especial.acao === "registrar") setRegistrando({});
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 lg:mb-6">
        <h1 className="m-0 min-w-0 text-2xl font-bold lg:text-[28px]">Oi, {primeiroNome(dados.nome)}!</h1>
        {botaoGeral && (
          <Button onClick={() => setRegistrando({})}>
            <Plus aria-hidden="true" />
            Registrar estudo
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-6">
        <div className={COLUNA}>
          <Card className="order-1" aria-labelledby="hoje-plano">
            <CardTitle id="hoje-plano">Seu plano de hoje</CardTitle>
            {dados.livre_hoje !== null && (
              <p className="m-0 mt-1 text-secundario">Você tem {formatarMinutos(dados.livre_hoje)} livres hoje.</p>
            )}

            {especial ? (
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
                    return (
                      <li key={b.meta_id} className="flex items-center gap-3 rounded-xl border border-solid border-borda p-3">
                        <CorMateria cor={b.materia_cor} />
                        <strong className="min-w-0 flex-1 font-semibold">
                          {b.materia_nome}: <span className="whitespace-nowrap">{formatarMinutos(b.minutos)}</span>
                        </strong>
                        <Button variante="contorno" onClick={() => setRegistrando({ materiaId: b.materia_id, minutos: b.minutos })}>
                          Registrar<span className="so-leitor"> {texto}</span>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )
            )}

            {informandoTempo && (
              <TempoLivre aoSalvar={() => { setInformandoTempo(false); setAviso(TEMPO_SALVO); carregar(); }} />
            )}
          </Card>

          {dados.tarefas.length > 0 && (
            <Card className="order-5" aria-labelledby="hoje-tarefas">
              <CardTitle id="hoje-tarefas">Tarefas da semana</CardTitle>
              <ul className={LISTA}>
                {dados.tarefas.map((t) => (
                  <li key={t.meta_id} className="flex items-center gap-2">
                    <CorMateria cor={t.materia_cor} />
                    <span className="min-w-0 flex-1 font-medium">{t.descricao} ({t.materia_nome})</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className={COLUNA}>
          <Card className="order-2" aria-labelledby="hoje-sequencia">
            <CardTitle id="hoje-sequencia">Sequência</CardTitle>
            <div className="mt-3 flex items-center gap-4">
              <Flame className="size-8 shrink-0 text-laranja" aria-hidden="true" />
              {dados.sequencia === 0 ? (
                <p className="m-0">{textoSequencia(0)}</p>
              ) : (
                // Mesmo texto do briefing, com o número em destaque
                <p className="m-0 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[32px] font-bold leading-none text-laranja-texto">{dados.sequencia}</span>{" "}
                  <span>{textoSequencia(dados.sequencia).replace(`${dados.sequencia} `, "")}</span>
                </p>
              )}
            </div>
          </Card>

          <Card className="order-3" aria-labelledby="hoje-semana">
            <CardTitle id="hoje-semana">Nesta semana</CardTitle>
            {semana === 0 ? (
              <div className="mt-3">
                <TelaVazia icone={Clock} texto="Nenhum estudo nesta semana ainda." />
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-4">
                <Clock className="size-8 shrink-0 text-link" aria-hidden="true" />
                <p className="m-0 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[32px] font-bold leading-none">{formatarMinutos(semana)}</span>{" "}
                  <span>estudados</span>
                </p>
              </div>
            )}
          </Card>

          <Card className="order-4" aria-labelledby="hoje-metas">
            <CardTitle id="hoje-metas">Metas desta semana</CardTitle>
            {metas.length === 0 ? (
              <div className="mt-3">
                <TelaVazia icone={Target} texto="Você ainda não tem metas nesta semana." />
              </div>
            ) : (
              <ul className={LISTA}>
                {metas.map((m) => <Meta key={m.id} meta={m} />)}
              </ul>
            )}
          </Card>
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
