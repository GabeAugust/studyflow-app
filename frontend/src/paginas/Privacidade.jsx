import { useEffect, useState } from "react";
import MenuPublico from "../componentes/MenuPublico.jsx";
import Rodape from "../componentes/Rodape.jsx";
import ApagarDados from "../componentes/ApagarDados.jsx";
import ApagarConta from "../componentes/ApagarConta.jsx";
import { Link } from "../navegacao.jsx";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/componentes/ui/button";
import { Card } from "@/componentes/ui/card";
import { lerConta } from "../api.js";

// Página de privacidade (texto do briefing 6.13) com o formulário de exclusão da lista de espera
export default function Privacidade() {
  // O botão "Apagar minha conta" só aparece para quem está logado (a página continua pública)
  // null = ainda conferindo a sessão (o topo não mostra os botões para eles não piscarem)
  const [comSessao, setComSessao] = useState(null);
  useEffect(() => {
    let ativo = true;
    lerConta().then((r) => {
      if (ativo) setComSessao(r.estado === "ok");
    });
    return () => { ativo = false; };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col">
      <MenuPublico semBotoes={comSessao !== false} />
      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 py-6 lg:py-10">
        {/* Volta para Hoje com sessão; sem sessão, para a página inicial */}
        <Button asChild variante="discreto" className="-ml-3 mb-3 px-3">
          <Link href={comSessao ? "/hoje" : "/"}>
            <ArrowLeft aria-hidden="true" />
            Voltar
          </Link>
        </Button>
        <h1 className="m-0 mb-4 text-2xl font-bold lg:text-[28px]">Privacidade no StudyFlow</h1>
        <Card>
          <p className="mt-0">O StudyFlow é um projeto criado para fins de estudo. Ele funciona de verdade, mas ainda está em fase de testes.</p>

          <h2 className="mb-2 mt-7 text-lg font-bold">Quais dados guardamos</h2>
          <ul className="pl-5">
            <li>Da sua conta: nome, e-mail, senha e a data de criação. A senha fica guardada de forma embaralhada, e nem a equipe consegue lê-la.</li>
            <li>Do seu uso: matérias, cursos, metas, tempo livre e registros de estudo. Matérias, metas e registros guardam também a data em que foram criados.</li>
            <li>Um cookie de sessão, que mantém você conectado. Ele não serve para propaganda nem para medir visitas. No servidor, guardamos uma versão embaralhada desse cookie e a data em que ele vence. A sessão dura até 30 dias, ou até você sair.</li>
            <li>Quando alguém erra a senha, guardamos por 15 minutos uma versão embaralhada do e-mail digitado. Isso serve só para bloquear quem tenta adivinhar senhas.</li>
          </ul>

          <h2 className="mb-2 mt-7 text-lg font-bold">Para que usamos</h2>
          <ul className="pl-5">
            <li>Para montar seu plano de estudos e mostrar seu progresso.</li>
            <li>Não vendemos seus dados e não enviamos propaganda.</li>
          </ul>

          <h2 className="mb-2 mt-7 text-lg font-bold">Onde ficam</h2>
          <p>Os dados ficam em serviços de hospedagem e de banco de dados contratados para manter o site no ar. Só você vê os dados da sua conta.</p>
          <p>A hospedagem também pode registrar dados técnicos de acesso, como o endereço IP, para manter o site seguro e funcionando.</p>

          <h2 className="mb-2 mt-7 text-lg font-bold">Como apagar sua conta</h2>
          <p>Entre no app e use o botão "Apagar minha conta". Tudo é apagado na hora, inclusive as sessões.</p>
          {comSessao && <ApagarConta />}

          <h2 className="mb-2 mt-7 text-lg font-bold">Lista de espera</h2>
          <p>Se você entrou na lista de espera antes do app existir, guardamos seu e-mail, a data, a origem, a resposta opcional e seu convite. Para apagar esses dados, digite o e-mail abaixo.</p>
          <ApagarDados />
        </Card>
      </main>
      <Rodape semPrivacidade />
    </div>
  );
}
