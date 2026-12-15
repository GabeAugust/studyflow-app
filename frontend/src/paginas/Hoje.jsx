import { useEffect, useState } from "react";
import CorMateria from "../componentes/CorMateria.jsx";
import RegistrarEstudo from "../componentes/RegistrarEstudo.jsx";
import TempoLivre from "../componentes/TempoLivre.jsx";
import { ir } from "../navegacao.jsx";
import { lerHoje } from "../api.js";
import { formatarMinutos } from "../tempo.js";

// Textos do briefing 6.5
const FALHA_ABRIR = "Não foi possível carregar seu plano. Tente de novo.";

// Estados sem plano: texto e botão. acao: "materias" | "metas" | "tempo" | "registrar" | null
const ESTADOS = {
  sem_materias: { texto: "Comece cadastrando o que você estuda.", botao: "Cadastrar matéria", acao: "materias" },
  sem_metas: { texto: "Defina suas metas da semana para montar o plano.", botao: "Criar meta", acao: "metas" },
  sem_tempo_livre: { texto: "Diga quanto tempo você tem para estudar em cada dia.", botao: "Informar tempo livre", acao: "tempo" },
  folga: { texto: "Hoje é dia de folga. Descanse, ou registre um estudo extra.", botao: "Registrar estudo", acao: "registrar" },
  tempo_usado: { texto: "Você já usou o tempo de hoje. Bom trabalho!", botao: null, acao: null },
  todas_cumpridas: { texto: "Todas as metas da semana estão cumpridas. Mandou bem!", botao: null, acao: null },
};

// Texto da sequência
function textoSequencia(n) {
  if (n === 0) return "Estude hoje para começar uma sequência.";
  if (n === 1) return "1 dia seguido estudando";
  return `${n} dias seguidos estudando`;
}

export default function Hoje() {
  const [dados, setDados] = useState(null); // resposta de /api/hoje; null = carregando
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [registrando, setRegistrando] = useState(null); // null = fechada; {} = vazia; { materiaId, minutos } = de um bloco
  const [informandoTempo, setInformandoTempo] = useState(false);

  async function carregar() {
    const r = await lerHoje();
    if (r.estado === "ok") {
      setDados(r.dados);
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
      <>
        <p className="mensagem erro" role="alert">{FALHA_ABRIR}</p>
        <button type="button" onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</button>
      </>
    );
  }
  if (dados === null) return null; // ainda carregando

  const especial = ESTADOS[dados.estado]; // undefined quando o estado é "plano"
  const temMateria = dados.estado !== "sem_materias";

  function clicarEstado() {
    if (especial.acao === "materias") ir("/materias");
    else if (especial.acao === "metas") ir("/metas");
    else if (especial.acao === "tempo") setInformandoTempo(true);
    else if (especial.acao === "registrar") setRegistrando({});
  }

  return (
    <>
      <h1>Oi, {dados.nome}!</h1>
      <h2 className="titulo-hoje">Seu plano de hoje</h2>
      {dados.livre_hoje !== null && <p>Você tem {formatarMinutos(dados.livre_hoje)} livres hoje.</p>}

      {especial ? (
        <>
          <p>{especial.texto}</p>
          {especial.botao && !informandoTempo && <button type="button" onClick={clicarEstado}>{especial.botao}</button>}
        </>
      ) : (
        dados.blocos.length > 0 && (
          <ul className="lista-materias">
            {dados.blocos.map((b) => {
              const texto = `${b.materia_nome}: ${formatarMinutos(b.minutos)}`;
              return (
                <li key={b.meta_id} className="materia-linha">
                  <CorMateria cor={b.materia_cor} />
                  <div className="materia-texto"><strong>{texto}</strong></div>
                  <div className="materia-botoes">
                    <button type="button" onClick={() => setRegistrando({ materiaId: b.materia_id, minutos: b.minutos })}>
                      Registrar<span className="so-leitor"> {texto}</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}

      {informandoTempo && (
        <TempoLivre aoSalvar={() => { setInformandoTempo(false); carregar(); }} />
      )}

      {/* Em dia de folga o botão do estado já é "Registrar estudo" */}
      {temMateria && dados.estado !== "folga" && (
        <button type="button" className="secundario" onClick={() => setRegistrando({})}>Registrar estudo</button>
      )}

      {dados.tarefas.length > 0 && (
        <section aria-labelledby="titulo-tarefas">
          <h2 id="titulo-tarefas">Tarefas da semana</h2>
          <ul className="lista-materias">
            {dados.tarefas.map((t) => (
              <li key={t.meta_id} className="materia-linha">
                <CorMateria cor={t.materia_cor} />
                <div className="materia-texto"><strong>{t.descricao} ({t.materia_nome})</strong></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="sequencia-hoje">{textoSequencia(dados.sequencia)}</p>

      {registrando && (
        <RegistrarEstudo
          materiaId={registrando.materiaId}
          minutos={registrando.minutos}
          aoFechar={() => setRegistrando(null)}
          aoSalvar={carregar} // plano e sequência mudam sem recarregar a página
        />
      )}
    </>
  );
}
