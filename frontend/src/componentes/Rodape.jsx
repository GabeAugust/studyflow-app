import { comEntrada } from "../entrada.js";

// semPrivacidade: na própria página de privacidade, o link não aparece
export default function Rodape({ semPrivacidade = false }) {
  return (
    <footer>
      <div className="container">
        StudyFlow é um projeto fictício, criado para fins de estudo.
        {!semPrivacidade && (
          <>
            {" "}
            <a href={comEntrada("/privacidade")}>Privacidade</a>
          </>
        )}
      </div>
    </footer>
  );
}
