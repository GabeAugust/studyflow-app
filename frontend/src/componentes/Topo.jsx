export default function Topo() {
  return (
    <header className="hero">
      <div className="container hero-texto">
        <p className="marca">StudyFlow</p>
        <p className="slogan">Menos caos. Mais código.</p>
        <h1>Seus estudos de TI, finalmente organizados</h1>
        <p className="subtitulo">Cadastre o que você estuda, defina metas para a semana e veja o que estudar hoje.</p>
        {/* Links normais por enquanto; as telas chegam nas próximas tarefas */}
        <div className="hero-botoes">
          <a className="botao" href="/criar-conta">Criar conta</a>
          <a className="botao secundario" href="/entrar">Entrar</a>
        </div>
      </div>
    </header>
  );
}
