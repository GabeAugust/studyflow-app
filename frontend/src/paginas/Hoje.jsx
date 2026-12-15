import { useState } from "react";
import RegistrarEstudo from "../componentes/RegistrarEstudo.jsx";

// Por enquanto /hoje só cumprimenta e abre a janela de registrar estudo.
// O plano de hoje vem em outra tarefa.
export default function Hoje({ nome }) {
  const [registrando, setRegistrando] = useState(false);
  return (
    <>
      <h1>Oi, {nome}!</h1>
      <button type="button" onClick={() => setRegistrando(true)}>Registrar estudo</button>
      {registrando && <RegistrarEstudo aoFechar={() => setRegistrando(false)} />}
    </>
  );
}
