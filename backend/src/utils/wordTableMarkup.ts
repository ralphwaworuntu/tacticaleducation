function decodeHtmlEntities(value: string) {
  const named: Record<string, string> = {
    amp: '&',
    apos: "'",
    gt: '>',
    lt: '<',
    nbsp: ' ',
    quot: '"',
  };

  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code.startsWith('#x')) return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
    if (code.startsWith('#')) return String.fromCodePoint(Number.parseInt(code.slice(1), 10));
    return named[code.toLowerCase()] ?? entity;
  });
}

function cleanCell(value: string) {
  return decodeHtmlEntities(
    value
      .replace(/<br\s*\/?\s*>/gi, ' / ')
      .replace(/<\/(?:p|div|li)>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|');
}

/** Serialize Word table cells into a CSV-safe, non-HTML table representation. */
export function serializeWordTable(rows: string[][]) {
  const normalizedRows = rows
    .map((row) => row.map((cell) => cleanCell(cell)))
    .filter((row) => row.some(Boolean));
  const columnCount = Math.max(0, ...normalizedRows.map((row) => row.length));
  if (!normalizedRows.length || !columnCount) return '';

  const formatRow = (row: string[]) =>
    `| ${Array.from({ length: columnCount }, (_, index) => row[index] ?? '').join(' | ')} |`;
  const header = normalizedRows[0]!;
  const separator = `| ${Array.from({ length: columnCount }, () => '---').join(' | ')} |`;

  return [formatRow(header), separator, ...normalizedRows.slice(1).map(formatRow)].join('\n');
}

/** Replace Mammoth's HTML tables with Markdown table text before the normal DOCX text parser runs. */
export function replaceHtmlTablesWithMarkdown(html: string) {
  return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (table) => {
    const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((row) =>
      [...(row[1] ?? '').matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => cell[1] ?? ''),
    );
    const markdown = serializeWordTable(rows);
    return markdown ? `\n\n${markdown}\n\n` : '';
  });
}
