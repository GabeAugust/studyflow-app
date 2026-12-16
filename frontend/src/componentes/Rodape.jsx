import { Link } from "../navegacao.jsx";

// semPrivacidade: na própria página de privacidade, o link não aparece.
export default function Rodape({ semPrivacidade = false }) {
  return (
    <footer className="border-0 border-t border-solid border-borda bg-cartao px-5 py-5 text-center text-[14.4px] text-secundario">
      StudyFlow é um projeto criado para fins de estudo.
      {!semPrivacidade && (
        <>
          {" "}
          <Link className="ml-2 inline-block py-2 text-link" href="/privacidade">Privacidade</Link>
        </>
      )}
    </footer>
  );
}
