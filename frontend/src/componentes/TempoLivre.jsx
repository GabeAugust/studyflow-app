import { useEffect, useRef, useState } from "react";
import { lerTempoLivre, salvarTempoLivre } from "../api.js";
import { formatarMinutos } from "../tempo.js";

// Textos do briefing 6.8 e 6.14
const DIAS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const ERRO_LIMITE = "Use de 0 a 720 minutos por dia.";
const FALHA_SALVAR = "Não foi possível salvar. Tente de novo.";
const FALHA_ABRIR = "Não foi possível abrir o StudyFlow agora. Tente de novo.";

// Campo vazio vale 0. Devolve o número, ou null se não for inteiro de 0 a 720.
function lerMinutos(texto) {
  const t = texto.trim();
  if (t === "") return 0;
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n <= 720 ? n : null;
}

// Funciona sozinho: carrega e salva o tempo livre. aoSalvar(dias) é opcional.
export default function TempoLivre({ aoSalvar }) {
  const [valores, setValores] = useState(null); // 7 textos; null = carregando
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [erro, setErro] = useState(null); // { texto, campos: [índices inválidos] }
  const [aviso, setAviso] = useState(""); // texto lido em voz alta (aria-live)
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const campos = useRef([]);

  async function carregar() {
    const r = await lerTempoLivre();
    if (r.estado === "ok") {
      // Nunca salvou: campos vazios
      setValores(r.dias ? r.dias.map(String) : DIAS.map(() => ""));
      setFalhouAbrir(false);
    } else {
      setFalhouAbrir(true);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function mudar(indice, texto) {
    setValores(valores.map((v, i) => (i === indice ? texto : v)));
    setAviso("");
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (jaEnviando.current) return; // não envia duas vezes
    setAviso("");
    const numeros = valores.map(lerMinutos);
    const invalidos = numeros.map((n, i) => (n === null ? i : -1)).filter((i) => i >= 0);
    if (invalidos.length > 0) {
      // Valor fora do limite: mostra o erro no campo e não chama a API
      setErro({ texto: ERRO_LIMITE, campos: invalidos });
      campos.current[invalidos[0]].focus();
      return;
    }
    jaEnviando.current = true;
    setEnviando(true);
    setErro(null);
    const r = await salvarTempoLivre(numeros);
    jaEnviando.current = false;
    setEnviando(false);
    if (r.estado === "ok") {
      setValores(r.dias.map(String));
      setAviso("Tempo livre salvo.");
      if (aoSalvar) aoSalvar(r.dias);
    } else if (r.estado === "fora_do_limite") {
      setErro({ texto: ERRO_LIMITE, campos: numeros.map((_, i) => i) });
    } else {
      setErro({ texto: FALHA_SALVAR, campos: [] });
    }
  }

  if (falhouAbrir && valores === null) {
    return (
      <>
        <p className="mensagem erro" role="alert">{FALHA_ABRIR}</p>
        <button type="button" onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</button>
      </>
    );
  }
  if (valores === null) return null; // ainda carregando

  // Total muda enquanto a pessoa digita; valores inválidos não entram na soma
  const total = valores.reduce((soma, v) => soma + (lerMinutos(v) || 0), 0);

  return (
    <section className="tempo-livre" aria-labelledby="titulo-tempo-livre">
      <h2 id="titulo-tempo-livre">Seu tempo livre</h2>
      <p>Quantos minutos você tem para estudar em cada dia? Use 0 para dia de folga.</p>

      <form className="form" onSubmit={salvar} noValidate>
        {DIAS.map((dia, i) => {
          const invalido = erro && erro.campos.includes(i);
          return (
            <div className="dia-tempo" key={dia}>
              <label htmlFor={`tempo-dia-${i}`}>{dia}</label>
              <input
                id={`tempo-dia-${i}`} type="text" inputMode="numeric" autoComplete="off"
                ref={(el) => (campos.current[i] = el)}
                value={valores[i]} onChange={(e) => mudar(i, e.target.value)}
                aria-invalid={invalido ? true : undefined}
                aria-describedby={invalido ? "erro-tempo-livre" : undefined}
              />
              <span aria-hidden="true">min</span>
            </div>
          );
        })}

        <p className="total-tempo">Total na semana: {formatarMinutos(total)}</p>

        {erro && <p id="erro-tempo-livre" className="mensagem erro" role="alert">{erro.texto}</p>}

        <button type="submit" disabled={enviando}>Salvar tempo livre</button>
      </form>
      <p className="mensagem sucesso" aria-live="polite">{aviso}</p>
    </section>
  );
}
