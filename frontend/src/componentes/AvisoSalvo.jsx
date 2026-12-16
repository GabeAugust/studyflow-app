import { useEffect } from "react";
import { CircleCheck } from "lucide-react";

// Aviso de salvo (7.9): embaixo da tela, some depois de 3 segundos.
// A área aria-live fica sempre na página, para o leitor de tela ouvir o texto novo.
export default function AvisoSalvo({ texto, aoSumir }) {
  useEffect(() => {
    if (!texto) return;
    const relogio = setTimeout(aoSumir, 3000);
    return () => clearTimeout(relogio);
  }, [texto]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6 lg:pl-60" aria-live="polite">
      {texto && (
        <p className="m-0 flex items-center gap-2 rounded-xl border border-solid border-borda bg-cartao px-4 py-3 font-semibold text-texto shadow-lg motion-safe:animate-subir">
          <CircleCheck className="size-5 text-verde" aria-hidden="true" />
          {texto}
        </p>
      )}
    </div>
  );
}
