import Icone from "./Icones.jsx";

// Textos do briefing; "icone" escolhe o desenho
const BENEFICIOS = [
  { icone: "camadas", titulo: "Tudo em um só lugar", frase: "Reúna matérias, cursos e projetos sem se perder em dezenas de abas." },
  { icone: "alvo", titulo: "Saiba o que estudar hoje", frase: "Diga quanto tempo você tem, e o app mostra o próximo passo." },
  { icone: "grafico", titulo: "Veja seu progresso", frase: "Acompanhe suas metas da semana e mantenha o ritmo até o fim." },
];

export default function Beneficios() {
  return (
    <section className="container beneficios">
      <h2>Estude com mais foco e menos bagunça</h2>
      <ul>
        {BENEFICIOS.map((b) => (
          <li key={b.titulo} className="cartao-beneficio">
            <span className="icone"><Icone nome={b.icone} /></span>
            <h3>{b.titulo}</h3>
            <p>{b.frase}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
