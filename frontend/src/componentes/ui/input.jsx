import { cn } from "@/lib/utils";

// Campo da base (7.4). Use sempre com um <label> visível.
export function Input({ className, ...resto }) {
  return (
    <input
      className={cn("m-0 min-h-11 rounded-[10px] border border-solid border-secundario bg-cartao px-3 text-base text-texto aria-invalid:border-erro", className)}
      {...resto}
    />
  );
}
