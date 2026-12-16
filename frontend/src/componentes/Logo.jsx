import { Zap } from "lucide-react";

// Logo da 7.6: quadrado roxo com raio branco e o nome
export default function Logo() {
  return (
    <p className="m-0 flex items-center gap-2 text-lg font-extrabold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white" aria-hidden="true">
        <Zap className="size-5" fill="currentColor" />
      </span>
      StudyFlow
    </p>
  );
}
