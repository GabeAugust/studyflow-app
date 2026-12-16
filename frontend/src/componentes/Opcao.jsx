// Opções em chips ou em faixa (segmentada), usadas nas janelas.
// São radios de verdade: setas e leitor de tela funcionam sozinhos.
// O círculo some; quem mostra a escolha é a borda e o fundo do rótulo.
const FOCO = "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-link";
const MARCADO = "has-[:checked]:border-link has-[:checked]:bg-ativo has-[:checked]:font-semibold";

export const GRUPO = "m-0 min-w-0 border-0 p-0";
export const ROTULO = "mb-1.5 p-0 text-[15px] font-semibold";
export const CHIP = `relative m-0 flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-solid border-borda px-4 ${MARCADO} ${FOCO}`;
export const PARTE = `relative m-0 flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-solid border-transparent text-center ${MARCADO} ${FOCO}`;

export default function Opcao({ className, children, ...resto }) {
  return (
    <label className={className}>
      <input type="radio" className="absolute m-0 size-px opacity-0" {...resto} />
      {children}
    </label>
  );
}
