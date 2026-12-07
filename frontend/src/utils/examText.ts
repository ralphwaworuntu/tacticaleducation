const MATRIX_LABEL_AT_LINE_END = /^(.*\b[A-Z](?:[₀-₉]|⁻¹)?(?:\s*[+×-]\s*[A-Z])?\s*=\s*)$/;
const MATRIX_CELL = /^[+\-−–]?(?:\d+(?:[.,]\d+)?(?:\s*[A-Za-z]\w*)?|[A-Za-z]\w*(?:\s*[+\-−–]\s*[A-Za-z0-9]+)?)$/;
const NUMERIC_MATRIX_CELL = /^[+\-−–]?(?:\d+(?:[.,]\d+)?|\d+\s*[A-Za-z])$/;

function isMatrixPrompt(prompt: string) {
  return /\bmatriks\b/i.test(prompt);
}

/** Repairs legacy CSV imports where nested Word matrix tables were flattened to one cell per line. */
export function formatExamPrompt(prompt: string) {
  if (!isMatrixPrompt(prompt)) return prompt;

  const lines = prompt.replace(/\r\n?/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index]?.match(MATRIX_LABEL_AT_LINE_END);
    if (!match) continue;

    const cells: string[] = [];
    let lastCellLine = index;
    let cursor = index + 1;
    for (; cursor < lines.length && cursor <= index + 16; cursor += 1) {
      const candidate = lines[cursor]?.trim() ?? '';
      if (!candidate) continue;
      if (!MATRIX_CELL.test(candidate)) break;
      cells.push(candidate);
      lastCellLine = cursor;
      if (cells.length === 4) break;
    }

    if (cells.length !== 4) continue;
    lines[index] = `${match[1]!.trimEnd()} [${cells[0]}, ${cells[1]}; ${cells[2]}, ${cells[3]}]`;
    lines.splice(index + 1, lastCellLine - index);
  }

  // Some Word tables have no "A =" label (e.g. two matrices compared with one another).
  // Rebuild only when two complete 2×2 cell blocks are separated by an equals-only line.
  const readMatrix = (start: number) => {
    const cells: string[] = [];
    let lastLine = start;
    for (let cursor = start; cursor < lines.length && cursor <= start + 12; cursor += 1) {
      const value = lines[cursor]?.trim() ?? '';
      if (!value) continue;
      if (!MATRIX_CELL.test(value)) return null;
      cells.push(value);
      lastLine = cursor;
      if (cells.length === 4) return { cells, lastLine };
    }
    return null;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const left = readMatrix(index);
    if (!left) continue;
    let equalsLine = left.lastLine + 1;
    while (equalsLine < lines.length && !lines[equalsLine]?.trim()) equalsLine += 1;
    if (lines[equalsLine]?.trim() !== '=') continue;
    let rightStart = equalsLine + 1;
    while (rightStart < lines.length && !lines[rightStart]?.trim()) rightStart += 1;
    const right = readMatrix(rightStart);
    if (!right) continue;
    const matrixText = (cells: string[]) => `[${cells[0]}, ${cells[1]}; ${cells[2]}, ${cells[3]}]`;
    lines.splice(index, right.lastLine - index + 1, `${matrixText(left.cells)} = ${matrixText(right.cells)}`);
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

/** Repairs legacy 2×2 matrix options like "5 8 1 8" while leaving scalar options unchanged. */
export function formatExamOption(label: string, matrixQuestion: boolean) {
  const value = label.trim();
  if (!matrixQuestion || !value || /^\[[^\]]*;[^\]]*\]$/.test(value)) return label;

  const cells = value.split(/[\s,;]+/).filter(Boolean);
  if (cells.length !== 4 || cells.some((cell) => !NUMERIC_MATRIX_CELL.test(cell))) return label;
  return `[${cells[0]}, ${cells[1]}; ${cells[2]}, ${cells[3]}]`;
}
