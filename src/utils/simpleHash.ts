// Hash simples apenas para uso local/demonstrativo.
// Não utilizar em produção para senhas reais.
export function simpleHash(input: string): string {
  try {
    const salted = `whatspix|${input}|salt`;
    return btoa(unescape(encodeURIComponent(salted)));
  } catch {
    return input;
  }
}