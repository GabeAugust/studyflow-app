import { useEffect, useRef, useState } from "react";
import CorMateria, { CORES } from "../componentes/CorMateria.jsx";
import { apagarMateria, listarMaterias, salvarMateria } from "../api.js";

// Textos do briefing 6.6 e 6.14
const TIPOS = [
  { id: "faculdade", nome: "Matéria da faculdade" },
  { id: "curso", nome: "Curso online" },
  { id: "projeto", nome: "Projeto" },
];
const ERROS_NOME = {
  nome_vazio: "Digite o nome da matéria.",
  nome_longo: "Use até 60 caracteres.",
};
const FALHA_SALVAR = "Não foi possível salvar. Tente de novo.";
const FALHA_ABRIR = "Não foi possível abrir o StudyFlow agora. Tente de novo.";
const NAO_ENCONTRADO = "Não encontramos este item.";

const FORM_NOVO = { id: null, nome: "", tipo: "faculdade", cor: "indigo" };

export default function Materias() {
  const [lista, setLista] = useState(null); // null = carregando
  const [falhouAbrir, setFalhouAbrir] = useState(false);
  const [form, setForm] = useState(null); // null = fechado; senão { id, nome, tipo, cor }
  const [erroForm, setErroForm] = useState(null); // { campo: "nome" | "geral", texto }
  const [apagando, setApagando] = useState(null); // matéria que espera confirmação
  const [aviso, setAviso] = useState(""); // texto lido em voz alta (aria-live)
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const campoNome = useRef(null);
  const botaoNova = useRef(null);
  const botaoCancelarApagar = useRef(null);

  // Lê a lista. Devolve true se deu certo.
  async function carregar() {
    const r = await listarMaterias();
    if (r.estado === "ok") {
      setLista(r.lista);
      setFalhouAbrir(false);
      return true;
    }
    setFalhouAbrir(true);
    return false;
  }

  useEffect(() => {
    carregar();
  }, []);

  // Abre o formulário e leva o foco para o nome; apagando, o foco vai para "Cancelar"
  useEffect(() => {
    if (form && campoNome.current) campoNome.current.focus();
  }, [form === null, form && form.id]);
  useEffect(() => {
    if (apagando && botaoCancelarApagar.current) botaoCancelarApagar.current.focus();
  }, [apagando]);

  function abrirForm(materia) {
    setAviso("");
    setErroForm(null);
    setApagando(null);
    setForm(materia ? { id: materia.id, nome: materia.nome, tipo: materia.tipo, cor: materia.cor } : { ...FORM_NOVO });
  }

  function fecharForm() {
    setForm(null);
    setErroForm(null);
    setTimeout(() => botaoNova.current && botaoNova.current.focus(), 0);
  }

  function mudar(campo, valor) {
    setForm({ ...form, [campo]: valor });
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (jaEnviando.current) return; // não envia duas vezes
    jaEnviando.current = true;
    setEnviando(true);
    setErroForm(null);
    const r = await salvarMateria(form.id, { nome: form.nome, tipo: form.tipo, cor: form.cor });
    jaEnviando.current = false;
    setEnviando(false);
    if (r.estado === "ok") {
      await carregar();
      fecharForm();
      setAviso("Matéria salva.");
    } else if (r.estado === "erro") {
      setErroForm({ campo: "nome", texto: ERROS_NOME[r.codigo] });
      campoNome.current.focus();
    } else if (r.estado === "nao_encontrado") {
      // A matéria sumiu (apagada em outro lugar): atualiza a lista e avisa
      await carregar();
      fecharForm();
      setAviso(NAO_ENCONTRADO);
    } else {
      setErroForm({ campo: "geral", texto: FALHA_SALVAR });
    }
  }

  async function apagar() {
    const materia = apagando;
    setEnviando(true);
    const r = await apagarMateria(materia.id);
    setEnviando(false);
    setApagando(null);
    if (r === "ok") {
      await carregar();
      setAviso("Matéria apagada.");
    } else if (r === "nao_encontrado") {
      await carregar();
      setAviso(NAO_ENCONTRADO);
    } else {
      setAviso(FALHA_SALVAR); // o briefing não tem texto próprio para falha ao apagar
    }
  }

  if (falhouAbrir && lista === null) {
    return (
      <>
        <p className="mensagem erro" role="alert">{FALHA_ABRIR}</p>
        <button type="button" onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</button>
      </>
    );
  }
  if (lista === null) return null; // ainda carregando: nada de dados antes da hora

  const nomeDoTipo = (id) => (TIPOS.find((t) => t.id === id) || TIPOS[0]).nome;

  return (
    <>
      <h1>Suas matérias e cursos</h1>

      {!form && (
        <button type="button" className="botao-nova" ref={botaoNova} onClick={() => abrirForm(null)}>
          Nova matéria
        </button>
      )}

      <p className={"mensagem" + (aviso === FALHA_SALVAR ? " erro" : " sucesso")} aria-live="polite">{aviso}</p>

      {form && (
        <form className="form form-materia" onSubmit={salvar} noValidate>
          <h2>{form.id ? "Editar matéria ou curso" : "Nova matéria ou curso"}</h2>

          <label htmlFor="materia-nome">Nome</label>
          <input
            id="materia-nome" type="text" maxLength={60} placeholder="Banco de Dados"
            ref={campoNome} value={form.nome} onChange={(e) => mudar("nome", e.target.value)}
            aria-invalid={erroForm && erroForm.campo === "nome" ? true : undefined}
            aria-describedby={erroForm && erroForm.campo === "nome" ? "erro-materia-nome" : undefined}
          />
          {erroForm && erroForm.campo === "nome" && (
            <p id="erro-materia-nome" className="mensagem erro" role="alert">{erroForm.texto}</p>
          )}

          <label htmlFor="materia-tipo">Tipo</label>
          <select id="materia-tipo" value={form.tipo} onChange={(e) => mudar("tipo", e.target.value)}>
            {TIPOS.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>

          <fieldset className="escolha-cor">
            <legend>Cor</legend>
            <div className="cores">
              {CORES.map((c) => (
                <label key={c.id} className="opcao-cor">
                  <input
                    type="radio" name="cor" value={c.id}
                    checked={form.cor === c.id} onChange={() => mudar("cor", c.id)}
                  />
                  <CorMateria cor={c.id} />
                </label>
              ))}
            </div>
          </fieldset>

          <button type="submit" disabled={enviando}>Salvar</button>
          <button type="button" className="secundario" onClick={fecharForm} disabled={enviando}>Cancelar</button>
          {erroForm && erroForm.campo === "geral" && (
            <p className="mensagem erro" role="alert">{erroForm.texto}</p>
          )}
        </form>
      )}

      {lista.length === 0 ? (
        <p>Você ainda não cadastrou nenhuma matéria.</p>
      ) : (
        <ul className="lista-materias">
          {lista.map((m) => (
            <li key={m.id}>
              <div className="materia-linha">
                <CorMateria cor={m.cor} />
                <div className="materia-texto">
                  <strong>{m.nome}</strong>
                  <span>{nomeDoTipo(m.tipo)}</span>
                </div>
              </div>
              <div className="materia-botoes">
                <button type="button" className="secundario" onClick={() => abrirForm(m)}>
                  Editar<span className="so-leitor"> {m.nome}</span>
                </button>
                <button type="button" className="secundario" onClick={() => { setForm(null); setAviso(""); setApagando(m); }}>
                  Apagar<span className="so-leitor"> {m.nome}</span>
                </button>
              </div>
              {apagando && apagando.id === m.id && (
                <div className="confirmacao" role="group" aria-labelledby="confirmar-apagar"
                  onKeyDown={(e) => { if (e.key === "Escape") setApagando(null); }}>
                  <p id="confirmar-apagar">Apagar {m.nome}? As metas e os registros desta matéria também serão apagados.</p>
                  <button type="button" onClick={apagar} disabled={enviando}>Sim, apagar</button>
                  <button type="button" className="secundario" ref={botaoCancelarApagar}
                    onClick={() => setApagando(null)} disabled={enviando}>Cancelar</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
