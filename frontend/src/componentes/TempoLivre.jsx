import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import AvisoSalvo from "./AvisoSalvo.jsx";
import TelaVazia from "./TelaVazia.jsx";
import { Button } from "@/componentes/ui/button";
import { CardTitle } from "@/componentes/ui/card";
import { Input } from "@/componentes/ui/input";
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

// Vai dentro de um cartão (Configurações e Plano de hoje).
// Funciona sozinho: carrega e salva o tempo livre. aoSalvar(dias) é opcional.
export default function TempoLivre({ aoSalvar }) {
  const [valores, setValores] = useState(null); // 7 textos; null = carregando
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [erro, setErro] = useState(null); // { texto, campos: [índices inválidos] }
  const [aviso, setAviso] = useState(""); // aviso de salvo (7.9), some sozinho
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

  const titulo = <CardTitle id="titulo-tempo-livre">Seu tempo livre</CardTitle>;

  if (falhouAbrir && valores === null) {
    return (
      <>
        {titulo}
        <div className="mt-3">
          <TelaVazia icone={CircleAlert} texto={FALHA_ABRIR} role="alert">
            <Button onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</Button>
          </TelaVazia>
        </div>
      </>
    );
  }
  if (valores === null) return titulo; // ainda carregando

  // Total muda enquanto a pessoa digita; valores inválidos não entram na soma
  const total = valores.reduce((soma, v) => soma + (lerMinutos(v) || 0), 0);

  return (
    <div>
      {titulo}
      <p className="mb-4 mt-2 text-secundario">Quantos minutos você tem para estudar em cada dia? Use 0 para dia de folga.</p>

      <form className="m-0" onSubmit={salvar} noValidate>
        {DIAS.map((dia, i) => {
          const invalido = erro && erro.campos.includes(i);
          return (
            <div className="mb-2 flex items-center gap-3" key={dia}>
              <label className="m-0 flex-1 font-medium" htmlFor={`tempo-dia-${i}`}>{dia}</label>
              <Input
                id={`tempo-dia-${i}`} type="text" inputMode="numeric" autoComplete="off"
                className={"w-24 text-right" + (invalido ? " border-2 border-[var(--erro)]" : "")}
                ref={(el) => (campos.current[i] = el)}
                value={valores[i]} onChange={(e) => mudar(i, e.target.value)}
                aria-invalid={invalido ? true : undefined}
                aria-describedby={invalido ? "erro-tempo-livre" : undefined}
              />
              <span className="text-secundario" aria-hidden="true">min</span>
            </div>
          );
        })}

        <p className="my-4 font-bold">Total na semana: {formatarMinutos(total)}</p>

        {erro && <p id="erro-tempo-livre" className="mensagem erro mb-4 mt-0" role="alert">{erro.texto}</p>}

        <Button type="submit" className="w-full" disabled={enviando}>Salvar tempo livre</Button>
      </form>
      <AvisoSalvo texto={aviso} aoSumir={() => setAviso("")} />
    </div>
  );
}
