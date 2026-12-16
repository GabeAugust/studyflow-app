import { ChartColumn, Layers, Target } from "lucide-react";
import { Card } from "@/componentes/ui/card";

// Textos do briefing (seção 3)
const BENEFICIOS = [
  { icone: Layers, titulo: "Tudo em um só lugar", frase: "Reúna matérias, cursos e projetos sem se perder em dezenas de abas." },
  { icone: Target, titulo: "Saiba o que estudar hoje", frase: "Diga quanto tempo você tem, e o app mostra o próximo passo." },
  { icone: ChartColumn, titulo: "Veja seu progresso", frase: "Acompanhe suas metas da semana e mantenha o ritmo até o fim." },
];

export default function Beneficios() {
  return (
    <section className="mx-auto max-w-[1100px] px-4 py-8 lg:px-8">
      <h2 className="m-0 mb-6 text-2xl font-bold lg:text-[28px]">Estude com mais foco e menos bagunça</h2>
      <ul className="m-0 grid list-none gap-4 p-0 lg:grid-cols-3 lg:gap-6">
        {BENEFICIOS.map(({ icone: Icone, titulo, frase }) => (
          <li key={titulo} className="flex">
            <Card className="w-full">
              <span className="flex size-12 items-center justify-center rounded-full bg-ativo text-link" aria-hidden="true">
                <Icone className="size-6" strokeWidth={1.75} />
              </span>
              <h3 className="m-0 mt-4 text-base font-semibold">{titulo}</h3>
              <p className="m-0 mt-1 text-secundario">{frase}</p>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
