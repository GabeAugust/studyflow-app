import Logo from "./Logo.jsx";
import { Link } from "../navegacao.jsx";
import { Button } from "@/componentes/ui/button";

// Menu do topo das páginas públicas (início e Privacidade)
// semBotoes: mostra só o logo (quem está logado não precisa de "Entrar" e "Criar conta")
export default function MenuPublico({ semBotoes = false }) {
  return (
    <header className="border-0 border-b border-solid border-borda bg-cartao">
      <nav className="mx-auto flex max-w-[1100px] items-center justify-between gap-2 min-h-[60px] px-3 py-2 sm:px-4 lg:px-8">
        <Link href="/" className="text-texto no-underline"><Logo /></Link>
        {!semBotoes && (
          <div className="flex gap-1 sm:gap-2">
            <Button asChild variante="discreto" className="whitespace-nowrap px-2 sm:px-4"><Link href="/entrar">Entrar</Link></Button>
            <Button asChild className="whitespace-nowrap px-3 sm:px-4"><Link href="/criar-conta">Criar conta</Link></Button>
          </div>
        )}
      </nav>
    </header>
  );
}
