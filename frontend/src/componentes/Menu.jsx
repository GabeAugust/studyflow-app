import { BookOpen, CalendarCheck, ChartColumn, LogOut, Settings, Target } from "lucide-react";
import Logo from "./Logo.jsx";
import { Link, ir } from "../navegacao.jsx";
import { sairDaConta } from "../api.js";
import { Button } from "@/componentes/ui/button";
import { cn } from "@/lib/utils";

// Itens e textos do briefing 6.4; ícones do 7.5
const PRINCIPAIS = [
  { texto: "Hoje", caminho: "/hoje", icone: CalendarCheck },
  { texto: "Metas", caminho: "/metas", icone: Target },
  { texto: "Matérias", caminho: "/materias", icone: BookOpen },
  { texto: "Progresso", caminho: "/progresso", icone: ChartColumn },
];
const CONFIGURACOES = { texto: "Configurações", caminho: "/configuracoes", icone: Settings };

function Item({ item: { texto, caminho, icone: Icone }, rota }) {
  return (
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
  );
}

// Menu do app (7.6). A partir de 1024 px é uma barra lateral; no celular, só as 5 abas
// ("Sair" e "Privacidade" ficam na tela de Configurações).
// rota: o caminho da tela atual. conta: { nome, email } da pessoa logada.
export default function Menu({ rota, conta }) {
  async function sair() {
    await sairDaConta();
    ir("/", true); // "voltar" não mostra dados: a tela do app confere a sessão de novo
  }

  return (
    <nav
      aria-label="Menu do app"
      className="menu fixed inset-x-0 bottom-0 z-30 border-0 border-t border-solid border-borda bg-cartao text-texto lg:top-0 lg:right-auto lg:flex lg:w-60 lg:flex-col lg:overflow-y-auto lg:border-t-0 lg:border-r lg:p-4"
    >
      <div className="mb-6 hidden px-3 pt-2 lg:block">
        <Logo />
      </div>
      <ul className="m-0 flex list-none p-0 lg:flex-col lg:gap-1">
        {PRINCIPAIS.map((item) => (
          <li key={item.caminho} className="flex-auto lg:flex-none">
            <Item item={item} rota={rota} />
          </li>
        ))}
        <li className="flex-auto lg:hidden">
          <Item item={CONFIGURACOES} rota={rota} />
        </li>
      </ul>

      {/* Pé da barra (só no computador) */}
      <div className="mt-auto hidden flex-col gap-1 pt-4 lg:flex">
        <Link className="rounded-md px-3 py-1 text-[13px] text-secundario" href="/privacidade">Privacidade</Link>
        <div className="my-2 flex items-center gap-3 border-0 border-t border-solid border-borda px-3 pt-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#4F46E5] font-bold text-white" aria-hidden="true">
            {conta.nome.trim().charAt(0).toLocaleUpperCase("pt-BR")}
          </span>
          {/* Texto longo é cortado só no visual: o leitor de tela lê tudo */}
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{conta.nome}</span>
            <span className="block truncate text-[13px] text-secundario" title={conta.email}>{conta.email}</span>
          </span>
        </div>
        <Item item={CONFIGURACOES} rota={rota} />
        <Button variante="discreto" className="w-full justify-start gap-3 px-3" onClick={sair}>
          <LogOut aria-hidden="true" strokeWidth={1.75} />
          Sair
        </Button>
      </div>
    </nav>
  );
}
