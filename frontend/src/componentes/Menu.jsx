import { BookOpen, CalendarCheck, ChartColumn, LogOut, Settings, Target } from "lucide-react";
import { Link, ir } from "../navegacao.jsx";
import { sairDaConta } from "../api.js";
import { Button } from "@/componentes/ui/button";
import { cn } from "@/lib/utils";

// Itens e textos do briefing 6.4; ícones do 7.5
const ITENS = [
  { texto: "Hoje", caminho: "/hoje", icone: CalendarCheck },
  { texto: "Metas", caminho: "/metas", icone: Target },
  { texto: "Matérias", caminho: "/materias", icone: BookOpen },
  { texto: "Progresso", caminho: "/progresso", icone: ChartColumn },
  { texto: "Configurações", caminho: "/configuracoes", icone: Settings },
];

function Logo() {
  return (
    <p className="m-0 flex items-center gap-2 text-lg font-extrabold">
      <span className="size-3 rounded-full bg-verde" aria-hidden="true" />
      StudyFlow
    </p>
  );
}

// Menu do app (7.6). A partir de 1024 px é uma barra lateral; no celular, abas embaixo.
// rota: o caminho da tela atual (ganha aria-current="page").
export default function Menu({ rota }) {
  async function sair() {
    await sairDaConta();
    ir("/", true); // "voltar" não mostra dados: a tela do app confere a sessão de novo
  }

  const botaoSair = (classe) => (
    <Button variante="discreto" className={classe} onClick={sair}>
      <LogOut aria-hidden="true" strokeWidth={1.75} />
      Sair
    </Button>
  );

  return (
    <div className="menu text-texto">
      {/* No celular: logo e "Sair" no alto ("Sair" vai para Configurações na tarefa 34) */}
      <div className="flex items-center justify-between border-0 border-b border-solid border-borda bg-cartao px-4 py-1 lg:hidden">
        <Logo />
        {botaoSair()}
      </div>

      <nav
        aria-label="Menu do app"
        className="fixed inset-x-0 bottom-0 z-30 border-0 border-t border-solid border-borda bg-cartao lg:top-0 lg:right-auto lg:flex lg:w-60 lg:flex-col lg:border-t-0 lg:border-r lg:p-4"
      >
        <div className="mb-6 hidden px-3 pt-2 lg:block">
          <Logo />
        </div>
        <ul className="m-0 flex list-none p-0 lg:flex-col lg:gap-1">
          {ITENS.map(({ texto, caminho, icone: Icone }) => (
            <li key={caminho} className="flex-auto lg:flex-none">
              <Link
                href={caminho}
                aria-current={rota === caminho ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] font-semibold text-secundario no-underline -outline-offset-2 lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-[10px] lg:px-3 lg:text-[15px]",
                  rota === caminho ? "bg-ativo text-link" : "hover:bg-ativo hover:text-texto"
                )}
              >
                <Icone className="size-5" aria-hidden="true" strokeWidth={1.75} />
                {texto}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-auto hidden lg:block">{botaoSair("w-full justify-start gap-3 px-3")}</div>
      </nav>
    </div>
  );
}
