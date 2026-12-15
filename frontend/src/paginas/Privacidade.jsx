import { useEffect, useState } from "react";
import Rodape from "../componentes/Rodape.jsx";
import ApagarDados from "../componentes/ApagarDados.jsx";
import ApagarConta from "../componentes/ApagarConta.jsx";
import { Link } from "../navegacao.jsx";
import { lerConta } from "../api.js";

// Página de privacidade (texto do briefing 6.13) com o formulário de exclusão da lista de espera
export default function Privacidade() {
  // O botão "Apagar minha conta" só aparece para quem está logado (a página continua pública)
  const [comSessao, setComSessao] = useState(false);
  useEffect(() => {
    let ativo = true;
    lerConta().then((r) => {
      if (ativo && r.estado === "ok") setComSessao(true);
    });
    return () => { ativo = false; };
  }, []);

  return (
    <>
      <main className="container privacidade">
        <h1>Privacidade no StudyFlow</h1>
        <p>O StudyFlow é um projeto criado para fins de estudo. Ele funciona de verdade, mas ainda está em fase de testes.</p>

        <h2>Quais dados guardamos</h2>
        <ul>
          <li>Da sua conta: nome, e-mail e senha. A senha fica guardada de forma embaralhada, e nem a equipe consegue lê-la.</li>
          <li>Do seu uso: matérias, cursos, metas, tempo livre e registros de estudo.</li>
          <li>Um cookie de sessão, que mantém você conectado. Ele não serve para propaganda nem para medir visitas.</li>
          <li>Quando alguém erra a senha, guardamos por 15 minutos uma versão embaralhada do e-mail digitado. Isso serve só para bloquear quem tenta adivinhar senhas.</li>
        </ul>

        <h2>Para que usamos</h2>
        <ul>
          <li>Para montar seu plano de estudos e mostrar seu progresso.</li>
          <li>Não vendemos seus dados e não enviamos propaganda.</li>
        </ul>

        <h2>Onde ficam</h2>
        <p>Os dados ficam em serviços de hospedagem e de banco de dados contratados para manter o site no ar. Só você vê os dados da sua conta.</p>
        <p>A hospedagem também pode registrar dados técnicos de acesso, como o endereço IP, para manter o site seguro e funcionando.</p>

        <h2>Como apagar sua conta</h2>
        <p>Entre no app e use o botão "Apagar minha conta". Tudo é apagado na hora.</p>
        {comSessao && <ApagarConta />}

        <h2>Lista de espera</h2>
        <p>Se você entrou na lista de espera antes do app existir, guardamos seu e-mail, a data, a origem, a resposta opcional e seu convite. Para apagar esses dados, digite o e-mail abaixo.</p>
        <ApagarDados />

        <p><Link href="/">Voltar ao início</Link></p>
      </main>
      <Rodape semPrivacidade />
    </>
  );
}
