import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, CircleAlert, Pencil, Plus, Trash2 } from "lucide-react";
import AvisoSalvo from "../componentes/AvisoSalvo.jsx";
import CorMateria, { CORES } from "../componentes/CorMateria.jsx";
import Opcao, { CHIP, GRUPO, PARTE, ROTULO } from "../componentes/Opcao.jsx";
import TelaVazia from "../componentes/TelaVazia.jsx";
import { Button } from "@/componentes/ui/button";
import { Card } from "@/componentes/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/componentes/ui/dialog";
import { Input } from "@/componentes/ui/input";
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
  const [aviso, setAviso] = useState(""); // problema, fica na tela
  const [salvou, setSalvou] = useState(""); // aviso de salvo (7.9), some sozinho
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const campoNome = useRef(null);
  const botaoNova = useRef(null);
  const quemAbriu = useRef(null); // o foco volta para lá quando a janela fecha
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

  // Limpa os avisos e guarda o botão que abriu a janela
  function preparar() {
    quemAbriu.current = document.activeElement;
    setAviso("");
    setSalvou("");
  }

  // O botão que abriu pode ter sumido (tela vazia, matéria apagada): aí o foco vai para "Nova matéria"
  function devolverFoco(evento) {
    evento.preventDefault();
    const alvo = quemAbriu.current?.isConnected ? quemAbriu.current : botaoNova.current;
    alvo?.focus();
  }

  function abrirForm(materia) {
    preparar();
    setErroForm(null);
    setForm(materia ? { id: materia.id, nome: materia.nome, tipo: materia.tipo, cor: materia.cor } : { ...FORM_NOVO });
  }

  function fecharForm() {
    setForm(null);
    setErroForm(null);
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
      setSalvou("Matéria salva.");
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
    if (jaEnviando.current) return;
    jaEnviando.current = true;
    const materia = apagando;
    setEnviando(true);
    const r = await apagarMateria(materia.id);
    jaEnviando.current = false;
    setEnviando(false);
    setApagando(null);
    if (r === "ok") {
      await carregar();
      setSalvou("Matéria apagada.");
      // A matéria saiu da lista junto com o botão que abriu a janela
      setTimeout(() => botaoNova.current?.focus(), 0);
    } else if (r === "nao_encontrado") {
      await carregar();
      setAviso(NAO_ENCONTRADO);
    } else {
      setAviso(FALHA_SALVAR); // o briefing não tem texto próprio para falha ao apagar
    }
  }

  if (falhouAbrir && lista === null) {
    return (
      <Card>
        <TelaVazia icone={CircleAlert} texto={FALHA_ABRIR} role="alert">
          <Button onClick={() => { setFalhouAbrir(false); carregar(); }}>Tentar de novo</Button>
        </TelaVazia>
      </Card>
    );
  }
  if (lista === null) return null; // ainda carregando: nada de dados antes da hora

  const nomeDoTipo = (id) => (TIPOS.find((t) => t.id === id) || TIPOS[0]).nome;
  const erroNome = erroForm && erroForm.campo === "nome";
  const vazia = lista.length === 0;

  // O mesmo botão aparece no topo ou, sem matérias, dentro da tela vazia
  const botaoNovaMateria = (
    <Button className="w-full sm:w-auto" ref={botaoNova} onClick={() => abrirForm(null)}>
      <Plus aria-hidden="true" />
      Nova matéria
    </Button>
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 lg:mb-6">
        <h1 className="m-0 text-2xl font-bold lg:text-[28px]">Suas matérias e cursos</h1>
        {!vazia && botaoNovaMateria}
      </div>

      <div aria-live="polite">
        {aviso && <p className={"mensagem mb-4 mt-0" + (aviso === FALHA_SALVAR ? " erro" : "")}>{aviso}</p>}
      </div>

      {vazia ? (
        <Card>
          <TelaVazia icone={BookOpen} texto="Você ainda não cadastrou nenhuma matéria.">{botaoNovaMateria}</TelaVazia>
        </Card>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 lg:grid-cols-2">
          {lista.map((m) => (
            <li key={m.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-solid border-borda bg-cartao p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <CorMateria cor={m.cor} />
                <div className="min-w-0 flex-1">
                  <strong className="block break-words font-semibold">{m.nome}</strong>
                  <span className="block text-sm text-secundario">{nomeDoTipo(m.tipo)}</span>
                </div>
              </div>
              <div className="mt-auto flex flex-wrap justify-end gap-2">
                <Button variante="contorno" onClick={() => abrirForm(m)}>
                  <Pencil aria-hidden="true" />
                  Editar<span className="so-leitor"> {m.nome}</span>
                </Button>
                <Button variante="discreto" onClick={() => { preparar(); setApagando(m); }}>
                  <Trash2 aria-hidden="true" />
                  Apagar<span className="so-leitor"> {m.nome}</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {form && (
        <Dialog open onOpenChange={(aberta) => { if (!aberta && !enviando) fecharForm(); }}>
          <DialogContent
            onInteractOutside={(e) => e.preventDefault()} // clicar fora não fecha
            onCloseAutoFocus={devolverFoco}
          >
            <DialogTitle>{form.id ? "Editar matéria ou curso" : "Nova matéria ou curso"}</DialogTitle>
            <form className="flex flex-col gap-3" onSubmit={salvar} noValidate>
              <div>
                <label className={"block " + ROTULO} htmlFor="materia-nome">Nome</label>
                <Input
                  className="box-border w-full" id="materia-nome" type="text" placeholder="Banco de Dados"
                  ref={campoNome} value={form.nome} onChange={(e) => mudar("nome", e.target.value)}
                  aria-invalid={erroNome ? true : undefined}
                  aria-describedby={erroNome ? "erro-materia-nome" : undefined}
                />
                {erroNome && <p id="erro-materia-nome" className="mensagem erro" role="alert">{erroForm.texto}</p>}
              </div>

              <fieldset className={GRUPO}>
                <legend className={ROTULO}>Tipo</legend>
                <div className="flex flex-wrap gap-2">
                  {TIPOS.map((t) => (
                    <Opcao key={t.id} className={CHIP} name="materia-tipo" value={t.id} checked={form.tipo === t.id} onChange={() => mudar("tipo", t.id)}>
                      <span>{t.nome}</span>
                    </Opcao>
                  ))}
                </div>
              </fieldset>

              <fieldset className={GRUPO}>
                <legend className={ROTULO}>Cor</legend>
                <div className="grid max-w-72 grid-cols-6 gap-0.5">
                  {/* A cor escolhida ganha borda, fundo e um check; o leitor de tela fala o nome */}
                  {CORES.map((c) => (
                    <Opcao key={c.id} className={PARTE + " min-w-0"} name="cor" value={c.id} checked={form.cor === c.id} onChange={() => mudar("cor", c.id)}>
                      <span className="flex size-7 items-center justify-center rounded-full" style={{ background: c.hex }} aria-hidden="true">
                        {form.cor === c.id && <Check className="size-5 rounded-full bg-white p-0.5 text-[#0F172A]" strokeWidth={4} />}
                      </span>
                      <span className="so-leitor">{c.nome}</span>
                    </Opcao>
                  ))}
                </div>
              </fieldset>

              {erroForm && erroForm.campo === "geral" && <p className="mensagem erro" role="alert">{erroForm.texto}</p>}

              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="submit" className="flex-1" disabled={enviando}>Salvar</Button>
                <Button variante="contorno" onClick={fecharForm} disabled={enviando}>Cancelar</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {apagando && (
        <Dialog open onOpenChange={(aberta) => { if (!aberta && !enviando) setApagando(null); }}>
          <DialogContent
            role="alertdialog"
            onInteractOutside={(e) => e.preventDefault()}
            // Na confirmação o foco começa em "Cancelar"
            onOpenAutoFocus={(e) => { e.preventDefault(); botaoCancelarApagar.current.focus(); }}
            onCloseAutoFocus={devolverFoco}
          >
            <DialogTitle className="break-words text-lg">
              Apagar {apagando.nome}? As metas e os registros desta matéria também serão apagados.
            </DialogTitle>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variante="contorno" ref={botaoCancelarApagar} onClick={() => setApagando(null)} disabled={enviando}>Cancelar</Button>
              <Button className="bg-[#DC2626] hover:bg-[#B91C1C]" onClick={apagar} disabled={enviando}>Sim, apagar</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <AvisoSalvo texto={salvou} aoSumir={() => setSalvou("")} />
    </>
  );
}
