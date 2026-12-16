// Barra verde de progresso. Não passa de 100%; o texto ao lado mostra o valor real.
export default function BarraProgresso({ feito, alvo, texto, nome }) {
  const parte = Math.min(feito, alvo);
  return (
    <div className="flex items-center gap-3">
      <div
        className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-borda"
        role="progressbar" aria-label={nome} aria-valuemin={0} aria-valuemax={alvo} aria-valuenow={parte} aria-valuetext={texto}
      >
        <div className="h-full rounded-full bg-verde motion-safe:animate-encher" style={{ width: `${(parte / alvo) * 100}%` }} />
      </div>
      <span className="shrink-0 text-sm text-secundario">{texto}</span>
    </div>
  );
}
