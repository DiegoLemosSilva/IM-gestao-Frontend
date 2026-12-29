/** Formata dígitos como (11) 91234-5678 (aceita 10 ou 11 dígitos). */
export function formatarTelefone(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);
  if (digitos.length > 2) {
    const numero = digitos.slice(2);
    const corte = numero.length > 8 ? 5 : 4;
    let formatado = `(${digitos.slice(0, 2)}) ${numero.slice(0, corte)}`;
    if (numero.length > corte) formatado += `-${numero.slice(corte)}`;
    return formatado;
  }
  return digitos ? `(${digitos}` : '';
}

/** Telefone brasileiro com DDD: 10 (fixo) ou 11 (celular) dígitos. */
export function telefoneValido(valor: string): boolean {
  const total = valor.replace(/\D/g, '').length;
  return total === 10 || total === 11;
}
