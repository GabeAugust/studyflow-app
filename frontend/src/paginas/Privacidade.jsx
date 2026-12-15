import Rodape from "../componentes/Rodape.jsx";
import ApagarDados from "../componentes/ApagarDados.jsx";
import { comEntrada } from "../entrada.js";

// Página de privacidade (texto do briefing 6.6, sem a parte da exclusão)
export default function Privacidade() {
  return (
    <>
      <main className="container privacidade">
        <h1>Privacidade no StudyFlow</h1>
        <p>O StudyFlow é um projeto fictício, criado para fins de estudo. O app ainda não existe e não tem data de lançamento.</p>

        <h2>Quais dados guardamos</h2>
        <ul>
          <li>Seu e-mail e a data da inscrição.</li>
          <li>O que você estuda, se você responder.</li>
          <li>De onde você veio: LinkedIn, Instagram, indicação ou direto.</li>
          <li>Seu código de convite e, se for o caso, o convite que trouxe você.</li>
        </ul>

        <h2>Para que usamos</h2>
        <ul>
          <li>O e-mail serve só para avisar sobre o lançamento.</li>
          <li>Os outros dados mostram, em números, como a lista cresce.</li>
          <li>Não vendemos seus dados e não enviamos propaganda.</li>
        </ul>

        <h2>Onde ficam</h2>
        <p>Os dados ficam em serviços de hospedagem e de banco de dados contratados para manter o site no ar. Só a equipe do projeto tem acesso à lista.</p>
        <p>A hospedagem também pode registrar dados técnicos de acesso, como o endereço IP, para manter o site seguro e funcionando. Não usamos cookies para medir visitas.</p>

        <h2>Como pedir a exclusão</h2>
        <p>Digite abaixo o e-mail que você usou na inscrição. Apagamos seus dados da lista na hora.</p>
        <ApagarDados />

        <p><a href={comEntrada("/")}>Voltar ao início</a></p>
      </main>
      <Rodape semPrivacidade />
    </>
  );
}
