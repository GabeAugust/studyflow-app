import Logo from "./Logo.jsx";
import PreviaApp from "./PreviaApp.jsx";
import { Link } from "../navegacao.jsx";
import { Button } from "@/componentes/ui/button";

// Menu do topo e destaque (briefing 6.1 e 7.10)
export default function Topo() {
  return (
    <>
      <header className="border-0 border-b border-solid border-borda bg-cartao">
        <nav className="mx-auto flex max-w-[1100px] items-center justify-between gap-2 px-3 py-2 sm:px-4 lg:px-8">
          <Logo />
          <div className="flex gap-1 sm:gap-2">
            <Button asChild variante="discreto" className="whitespace-nowrap px-2 sm:px-4"><Link href="/entrar">Entrar</Link></Button>
            <Button asChild className="whitespace-nowrap px-3 sm:px-4"><Link href="/criar-conta">Criar conta</Link></Button>
          </div>
        </nav>
      </header>

      {/* No computador a prévia fica à direita; no celular, embaixo */}
      <div className="mx-auto grid max-w-[1100px] grid-cols-[minmax(0,1fr)] items-center gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-12 lg:px-8 lg:py-16">
        <div>
          <h1 className="m-0 text-[32px] font-extrabold leading-tight lg:text-5xl">Seus estudos de TI, finalmente organizados</h1>
          <p className="mb-6 mt-4 text-lg text-secundario">Cadastre o que você estuda, defina metas para a semana e veja o que estudar hoje.</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="px-6"><Link href="/criar-conta">Criar conta</Link></Button>
            <Button asChild variante="contorno" className="px-6"><Link href="/entrar">Entrar</Link></Button>
          </div>
        </div>
        <PreviaApp />
      </div>
    </>
  );
}
