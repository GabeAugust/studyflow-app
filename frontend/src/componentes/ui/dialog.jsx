import * as Radix from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

// Janela da base (shadcn/ui). O Radix cuida do foco preso, do Esc e do leitor de tela.
export const Dialog = Radix.Root;

export function DialogContent({ className, children, ...resto }) {
  return (
    <Radix.Portal>
      <Radix.Overlay className="fixed inset-0 z-40 bg-slate-950/60" />
      <Radix.Content
        aria-describedby={undefined}
        className={cn(
          "janela fixed top-1/2 left-1/2 z-50 max-h-[calc(100%-24px)] w-[calc(100%-24px)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-solid border-borda bg-cartao p-5 text-texto shadow-xl lg:p-6",
          className
        )}
        {...resto}
      >
        {children}
      </Radix.Content>
    </Radix.Portal>
  );
}

export function DialogTitle({ className, ...resto }) {
  return <Radix.Title className={cn("m-0 mb-4 text-xl font-bold", className)} {...resto} />;
}
