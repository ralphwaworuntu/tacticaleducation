export type ExamContentBlock =
  | { kind: 'text'; value: string }
  | { kind: 'table'; headers: string[]; rows: string[][] };

function splitMarkdownRow(line: string) {
  const trimmed = line.trim();
  const content = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed;
  const withoutTrailingPipe = content.endsWith('|') && !content.endsWith('\\|')
    ? content.slice(0, -1)
    : content;
  const cells: string[] = [];
  let cell = '';
  for (let index = 0; index < withoutTrailingPipe.length; index += 1) {
    const character = withoutTrailingPipe[index]!;
    if (character === '\\' && index + 1 < withoutTrailingPipe.length) {
      const next = withoutTrailingPipe[index + 1]!;
      if (next === '|' || next === '\\') {
        cell += next;
        index += 1;
        continue;
      }
    }
    if (character === '|') {
      cells.push(cell.trim());
      cell = '';
    } else {
      cell += character;
    }
  }
  cells.push(cell.trim());
  return cells;
}

function isTableRow(line: string) {
  const trimmed = line.trim();
  return trimmed.startsWith('|') && trimmed.endsWith('|');
}

function isSeparatorRow(line: string) {
  const cells = splitMarkdownRow(line);
  return cells.length >= 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function parseExamContentBlocks(value: string): ExamContentBlock[] {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ExamContentBlock[] = [];
  let textLines: string[] = [];
  const flushText = () => {
    if (textLines.length) blocks.push({ kind: 'text', value: textLines.join('\n') });
    textLines = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const headerLine = lines[index] ?? '';
    const separatorLine = lines[index + 1] ?? '';
    if (!isTableRow(headerLine) || !isSeparatorRow(separatorLine)) {
      textLines.push(headerLine);
      continue;
    }

    const headers = splitMarkdownRow(headerLine);
    if (!headers.length) {
      textLines.push(headerLine);
      continue;
    }

    flushText();
    const rows: string[][] = [];
    index += 1;
    while (index + 1 < lines.length && isTableRow(lines[index + 1] ?? '')) {
      index += 1;
      const row = splitMarkdownRow(lines[index] ?? '');
      rows.push(Array.from({ length: headers.length }, (_, cellIndex) => row[cellIndex] ?? ''));
    }
    blocks.push({ kind: 'table', headers, rows });
  }
  flushText();
  return blocks;
}

export function containsExamTable(value: string | null | undefined) {
  return Boolean(value && parseExamContentBlocks(value).some((block) => block.kind === 'table'));
}
