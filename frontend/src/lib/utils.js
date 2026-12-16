import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Junta classes do Tailwind; a última ganha quando duas brigam (padrão do shadcn/ui)
export function cn(...classes) {
  return twMerge(clsx(classes));
}
