// Tela ou cartão vazio (7.8): ícone num círculo roxo claro, a frase e, se houver, o botão.
export default function TelaVazia({ icone: Icone, texto, children, ...resto }) {
  return (
    <div className="flex flex-col items-center gap-3 py-2 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-ativo text-link" aria-hidden="true">
        <Icone className="size-7" strokeWidth={1.75} />
      </span>
      <p className="m-0" {...resto}>{texto}</p>
      {children}
    </div>
  );
}
