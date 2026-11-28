/** Gera e baixa um CSV compatível com Excel brasileiro (separador ";" e BOM). */
export function baixarCSV(
  nomeArquivo: string,
  cabecalho: string[],
  linhas: (string | number)[][]
): void {
  const escapar = (valor: string | number) => {
    const texto = String(valor ?? "");
    return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };

  const conteudo = [cabecalho, ...linhas]
    .map(linha => linha.map(escapar).join(";"))
    .join("\r\n");

  const blob = new Blob([`\uFEFF${conteudo}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function numeroBR(valor: number, casas = 2): string {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}
