/** Lowercases text and drops its combining marks, so "Éxito" matches "exito". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
