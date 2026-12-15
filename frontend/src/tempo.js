// Formata minutos como texto curto: 45 -> "45 min", 60 -> "1 h", 90 -> "1 h 30 min"
export function formatarMinutos(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}
