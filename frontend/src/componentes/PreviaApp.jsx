import { CircleCheck, Flame } from "lucide-react";

// Exemplo da tela Hoje dentro de uma janela (briefing 7.10). É só desenho: nada clicável.
// Para o leitor de tela é uma imagem só. Pode ser usada em outras telas (ex.: Entrar).
const BLOCOS = [
  { texto: "Banco de Dados: 45 min", cor: "#4F46E5", parte: 70 },
  { texto: "Algoritmos: 30 min", cor: "#EC4899", parte: 45 },
  { texto: "Projeto de React: 15 min", cor: "#0EA5E9", parte: 25 },
];

export default function PreviaApp({ className = "" }) {
  return (
    <div
      role="img" aria-label="Prévia da tela Hoje do StudyFlow"
      className={"overflow-hidden rounded-2xl border border-solid border-borda bg-fundo text-left text-texto shadow-xl " + className}
    >
      <div aria-hidden="true">
        {/* Barra da janela */}
        <div className="flex gap-1.5 border-0 border-b border-solid border-borda bg-cartao px-4 py-3">
          <span className="size-2.5 rounded-full bg-borda" />
          <span className="size-2.5 rounded-full bg-borda" />
          <span className="size-2.5 rounded-full bg-borda" />
        </div>

        <div className="flex flex-col gap-3 p-4">
          <p className="m-0 text-xl font-bold">Oi, Ana!</p>

          <div className="rounded-xl border border-solid border-borda bg-cartao p-4">
            <p className="m-0 font-semibold">Seu plano de hoje</p>
            <p className="m-0 mt-1 text-sm text-secundario">Você tem 1 h 30 min livres hoje.</p>
            {BLOCOS.map((b) => (
              <div key={b.texto} className="mt-3">
                <p className="m-0 mb-1.5 flex items-center gap-2 text-sm font-medium">
                  <span className="size-3 shrink-0 rounded-full" style={{ background: b.cor }} />
                  {b.texto}
                </p>
                <div className="h-2 rounded-full bg-borda">
                  <div className="h-full rounded-full bg-verde motion-safe:animate-encher" style={{ width: `${b.parte}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-solid border-borda bg-cartao p-4">
            <Flame className="size-7 shrink-0 text-laranja" />
            <p className="m-0 flex-1 font-semibold text-laranja-texto">5 dias seguidos estudando</p>
            <CircleCheck className="size-5 shrink-0 text-verde" />
          </div>
        </div>
      </div>
    </div>
  );
}
