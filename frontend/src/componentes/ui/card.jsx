import { cn } from "@/lib/utils";

// Cartão da base (7.4): cantos de 16 px, borda fina e sombra leve
export function Card({ className, ...resto }) {
  return (
    <section
      className={cn("min-w-0 rounded-2xl border border-solid border-borda bg-cartao p-5 shadow-sm lg:p-6", className)}
      {...resto}
    />
  );
}

export function CardTitle({ className, ...resto }) {
  return <h2 className={cn("m-0 text-base font-semibold leading-snug", className)} {...resto} />;
}
