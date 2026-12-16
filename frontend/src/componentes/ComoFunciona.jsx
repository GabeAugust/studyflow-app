import { Link } from "../navegacao.jsx";
import { Button } from "@/componentes/ui/button";

// Textos do briefing (6.1)
const PASSOS = [
  "Cadastre suas matérias, cursos e projetos.",
  "Defina metas para a semana e diga quanto tempo você tem.",
  "Abra o app e veja o que estudar hoje.",
];

// Passos e chamada final, na mesma largura dos benefícios
export default function ComoFunciona() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-10 pt-8 lg:px-8">
      <h2 className="m-0 mb-6 text-2xl font-bold lg:text-[28px]">Como funciona</h2>
      <ol className="m-0 grid list-none gap-4 p-0 lg:grid-cols-3 lg:gap-6">
        {PASSOS.map((texto, i) => (
          <li key={texto} className="flex items-center gap-4 rounded-2xl border border-solid border-borda bg-cartao p-5 lg:p-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] font-bold text-white" aria-hidden="true">
              {i + 1}
            </span>
            <p className="m-0 font-medium">{texto}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl bg-[#4F46E5] px-5 py-10 text-center text-white">
        <p className="m-0 text-2xl font-bold">Comece hoje. Leva menos de um minuto.</p>
        <Button asChild className="bg-white px-6 text-[#4338CA] hover:bg-[#EEF2FF] focus-visible:outline-white">
          <Link href="/criar-conta">Criar conta</Link>
        </Button>
      </div>
    </div>
  );
}
