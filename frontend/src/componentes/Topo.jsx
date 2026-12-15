import Formulario from "./Formulario.jsx";

export default function Topo({ entrada }) {
  return (
    <header className="hero">
      <div className="container hero-grade">
        <div className="hero-texto">
          <p className="marca">StudyFlow</p>
          <p className="slogan">Menos caos. Mais código.</p>
          <h1>Seus estudos de TI, finalmente organizados</h1>
          <p className="subtitulo">O StudyFlow reúne o que você precisa estudar e mostra o próximo passo. Entre na lista de espera e saiba primeiro quando o app chegar.</p>
        </div>
        <Formulario entrada={entrada} />
      </div>
    </header>
  );
}
