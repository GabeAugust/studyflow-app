// Barra verde de progresso. Não passa de 100%; "texto" é o que o leitor de tela ouve.
export default function BarraProgresso({ feito, alvo, texto, nome }) {
  const parte = Math.min(feito, alvo);
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-borda"
      role="progressbar" aria-label={nome} aria-valuemin={0} aria-valuemax={alvo} aria-valuenow={parte} aria-valuetext={texto}
    >
      <div className="h-full rounded-full bg-verde motion-safe:animate-encher" style={{ width: `${(parte / alvo) * 100}%` }} />
    </div>
  );
}
