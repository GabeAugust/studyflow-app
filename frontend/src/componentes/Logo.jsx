import { Zap } from "lucide-react";

// Logo da 7.6: quadrado roxo com raio branco e o nome
export default function Logo({ invertido = false }) {
  // Sobre fundo roxo, as cores do quadrado se invertem para ele não sumir
  const cores = invertido ? "bg-white text-[#4F46E5]" : "bg-[#4F46E5] text-white";
  return (
    <p className="m-0 flex items-center gap-2 text-lg font-extrabold">
      <span className={"flex size-8 items-center justify-center rounded-lg " + cores} aria-hidden="true">
        <Zap className="size-5" fill="currentColor" />
      </span>
      StudyFlow
    </p>
  );
}
