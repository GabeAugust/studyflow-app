import { Link } from "../navegacao.jsx";

export default function Topo() {
  return (
    <header className="hero">
      <div className="container hero-texto">
        <p className="marca">StudyFlow</p>
        <p className="slogan">Menos caos. Mais código.</p>
        <h1>Seus estudos de TI, finalmente organizados</h1>
        <p className="subtitulo">Cadastre o que você estuda, defina metas para a semana e veja o que estudar hoje.</p>
        <div className="hero-botoes">
          <Link className="botao" href="/criar-conta">Criar conta</Link>
          <Link className="botao secundario" href="/entrar">Entrar</Link>
        </div>
      </div>
    </header>
  );
}
