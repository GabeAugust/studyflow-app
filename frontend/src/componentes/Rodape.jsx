import { Link } from "../navegacao.jsx";

// semPrivacidade: na própria página de privacidade, o link não aparece
export default function Rodape({ semPrivacidade = false }) {
  return (
    <footer>
      <div className="container">
        StudyFlow é um projeto criado para fins de estudo.
        {!semPrivacidade && (
          <>
            {" "}
            <Link href="/privacidade">Privacidade</Link>
          </>
        )}
      </div>
    </footer>
  );
}
