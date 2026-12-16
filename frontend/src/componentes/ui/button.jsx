import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Botão da base (shadcn/ui). Altura mínima de 44 px; encolhe de leve ao clicar.
const botao = cva(
  "m-0 inline-flex w-auto min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-solid px-4 py-2 text-[15px] font-semibold no-underline motion-safe:transition motion-safe:active:scale-[0.97] disabled:cursor-progress [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variante: {
        principal: "border-transparent bg-roxo text-white hover:bg-roxo-escuro",
        contorno: "border-borda bg-cartao text-texto hover:bg-ativo",
        discreto: "border-transparent bg-transparent text-secundario hover:bg-ativo hover:text-texto",
      },
    },
    defaultVariants: { variante: "principal" },
  }
);

export function Button({ className, variante, asChild = false, type = "button", ...resto }) {
  const Elemento = asChild ? Slot : "button";
  return <Elemento type={asChild ? undefined : type} className={cn(botao({ variante }), className)} {...resto} />;
}
