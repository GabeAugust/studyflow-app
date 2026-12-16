import { Link } from "../navegacao.jsx";

// semPrivacidade: na própria página de privacidade, o link não aparece.
// novo: rodapé no visual novo (claro e escuro); as telas antigas usam o de sempre.
export default function Rodape({ semPrivacidade = false, novo = false }) {
  return (
    <footer className={novo ? "border-0 border-t border-solid border-borda bg-cartao text-center text-secundario" : undefined}>
      <div className="container">
        StudyFlow é um projeto criado para fins de estudo.
        {!semPrivacidade && (
          <>
            {" "}
            <Link className={novo ? "inline-block py-2 text-link" : undefined} href="/privacidade">Privacidade</Link>
          </>
        )}
      </div>
    </footer>
  );
}
