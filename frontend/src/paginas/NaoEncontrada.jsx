import Rodape from "../componentes/Rodape.jsx";
import { Link } from "../navegacao.jsx";
import { Button } from "@/componentes/ui/button";
import { Card } from "@/componentes/ui/card";

// Texto do briefing 6.14
export default function NaoEncontrada() {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-[420px] text-center">
          <h1 className="m-0 mb-4 text-2xl font-bold">Página não encontrada.</h1>
          <Button asChild><Link href="/">Voltar ao início</Link></Button>
        </Card>
      </main>
      <Rodape />
    </div>
  );
}
