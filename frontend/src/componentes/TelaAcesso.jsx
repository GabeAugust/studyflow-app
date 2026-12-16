import Logo from "./Logo.jsx";
import PreviaApp from "./PreviaApp.jsx";
import Rodape from "./Rodape.jsx";
import { Link } from "../navegacao.jsx";
import { Card } from "@/componentes/ui/card";

// Layout de Criar conta e Entrar (briefing 7.11):
// computador em duas metades (roxa e formulário); celular só com logo e formulário.
export default function TelaAcesso({ titulo, children }) {
  return (
    <div className="app-novo flex min-h-dvh flex-col text-texto">
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-2">
        {/* Metade roxa: some no celular */}
        <div className="hidden flex-col items-center justify-center bg-roxo px-8 py-10 text-white lg:flex [&_a:focus-visible]:outline-white">
          <div className="w-full max-w-[440px]">
            <Link href="/" className="inline-block rounded-lg text-white no-underline">
              <Logo invertido />
            </Link>
            <p className="mb-0 mt-6 text-3xl font-extrabold leading-tight">Menos caos. Mais código.</p>
            <p className="mb-8 mt-3 text-lg">O app que organiza seus estudos de TI e mostra o que estudar hoje.</p>
            <PreviaApp className="text-texto" />
          </div>
        </div>

        <main className="flex flex-col items-center justify-center gap-6 px-4 py-8 lg:px-8">
          <Link href="/" className="rounded-lg text-texto no-underline lg:hidden">
            <Logo />
          </Link>
          <Card className="w-full max-w-[420px]">
            <h1 className="m-0 mb-4 text-2xl font-bold">{titulo}</h1>
            {children}
          </Card>
        </main>
      </div>
      <Rodape novo />
    </div>
  );
}
