import { useRef, useState } from "react";
import { Button } from "@/componentes/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/componentes/ui/dialog";
import { Input } from "@/componentes/ui/input";
import { apagarConta } from "../api.js";
import { irParaInicioContaApagada } from "../navegacao.jsx";

// Textos do briefing 6.12 e 6.3
const ERRO_SENHA = "Senha incorreta.";
const ERRO_VAZIA = "Digite sua senha.";
const ERRO_MUITAS = "Muitas tentativas. Espere alguns minutos e tente de novo.";
const ERRO_FALHA = "Não foi possível apagar sua conta. Tente de novo em instantes.";

const VERMELHO = "bg-[#DC2626] hover:bg-[#B91C1C]";

// Botão "Apagar minha conta" que abre a confirmação com senha.
export default function ApagarConta() {
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const jaEnviando = useRef(false); // trava na hora, mesmo antes da tela atualizar
  const botaoAbrir = useRef(null);
  const botaoCancelar = useRef(null);
  const campoSenha = useRef(null);

  function fechar() {
    setAberto(false);
    setSenha("");
    setErro("");
  }

  async function apagar(evento) {
    evento.preventDefault();
    if (jaEnviando.current) return; // não envia duas vezes
    if (senha === "") {
      // Senha vazia: nem chama a API
      setErro(ERRO_VAZIA);
      campoSenha.current.focus();
      return;
    }
    jaEnviando.current = true;
    setEnviando(true);
    setErro("");
    const r = await apagarConta(senha);
    if (r === "ok") {
      irParaInicioContaApagada(); // a página inicial mostra o aviso
      return;
    }
    jaEnviando.current = false;
    setEnviando(false);
    setSenha("");
    setErro(r === "incorreta" ? ERRO_SENHA : r === "muitas" ? ERRO_MUITAS : ERRO_FALHA);
    campoSenha.current.focus();
  }

  return (
    <>
      <Button className={VERMELHO} ref={botaoAbrir} onClick={() => setAberto(true)}>
        Apagar minha conta
      </Button>

      <Dialog open={aberto} onOpenChange={(abrir) => { if (!abrir && !enviando) fechar(); }}>
        <DialogContent
          role="alertdialog"
          aria-describedby="explica-apagar-conta"
          onInteractOutside={(e) => e.preventDefault()}
          // Ao abrir, o foco vai para "Cancelar" (o lado seguro); ao fechar, volta ao botão
          onOpenAutoFocus={(e) => { e.preventDefault(); botaoCancelar.current.focus(); }}
          onCloseAutoFocus={(e) => { e.preventDefault(); botaoAbrir.current?.focus(); }}
        >
          <DialogTitle>Apagar minha conta</DialogTitle>
          <p id="explica-apagar-conta" className="m-0 mb-4">
            Isto apaga sua conta, suas matérias, metas, tempo livre e registros de estudo. Não dá para desfazer.
          </p>
          <form className="m-0 flex flex-col gap-2" onSubmit={apagar} noValidate>
            <label className="m-0 font-semibold" htmlFor="apagar-senha">Digite sua senha para confirmar</label>
            <Input
              id="apagar-senha" type="password" autoComplete="current-password" ref={campoSenha}
              value={senha} onChange={(e) => setSenha(e.target.value)}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? "erro-apagar-conta" : undefined}
            />
            {erro && <p id="erro-apagar-conta" className="mensagem erro m-0" role="alert">{erro}</p>}
            <div className="mt-2 flex flex-wrap justify-end gap-2">
              <Button variante="contorno" ref={botaoCancelar} onClick={fechar} disabled={enviando}>Cancelar</Button>
              <Button type="submit" className={VERMELHO} disabled={enviando}>Apagar minha conta</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
