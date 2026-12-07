import JSZip from 'jszip';

/**
 * Mammoth mengabaikan rumus Word (OMML: m:oMath / m:oMathPara) dan garis horizontal VML.
 * Modul ini menulis ulang document.xml sebelum dibaca mammoth:
 * - setiap rumus diganti teks matematika Unicode (mis. "√(28² + 21²) = 35", "4/8 = x/14");
 * - garis horizontal pemisah soal diganti baris baru agar nomor soal berikutnya tetap terdeteksi.
 */

type XmlNode = {
  name: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text?: string;
};

const SUPERSCRIPT: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ',
};
const SUBSCRIPT: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎',
};

function decodeXml(value: string) {
  return value
    .replace(/&#x([\da-f]+);/gi, (_m, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function encodeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function decodeHtml(value: string) {
  return value
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

function findHtmlTableRanges(html: string) {
  const stack: number[] = [];
  const ranges: Array<{ start: number; end: number }> = [];
  for (const match of html.matchAll(/<\/?table\b[^>]*>/gi)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (/^<\//.test(token)) {
      const start = stack.pop();
      if (start !== undefined) ranges.push({ start, end: index + token.length });
    } else if (!/\/\s*>$/.test(token)) {
      stack.push(index);
    }
  }
  return ranges;
}

/** Return table rows/cells at the current nesting level, ignoring nested tables. */
function directTableParts(markup: string, tag: 'tr' | 'td' | 'th') {
  const parts: string[] = [];
  let tableDepth = 0;
  let partStart = -1;
  let partDepth = 0;
  const tokens = /<\/?table\b[^>]*>|<\/?(?:tr|td|th)\b[^>]*>/gi;
  for (const match of markup.matchAll(tokens)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (/^<table\b/i.test(token)) {
      tableDepth += 1;
      continue;
    }
    if (/^<\/table/i.test(token)) {
      tableDepth = Math.max(0, tableDepth - 1);
      continue;
    }
    const tagName = token.match(/^<\/?(tr|td|th)\b/i)?.[1]?.toLowerCase();
    if (tableDepth !== 0 || tagName !== tag) continue;
    if (/^<\//.test(token)) {
      partDepth -= 1;
      if (partDepth === 0 && partStart >= 0) {
        parts.push(markup.slice(partStart, index));
        partStart = -1;
      }
    } else {
      if (partDepth === 0) partStart = index + token.length;
      partDepth += 1;
    }
  }
  return parts;
}

function tableCellText(cell: string) {
  return decodeHtml(
    cell
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/** Render nested 2×2 Word matrix tables as compact, readable text for question/options. */
export function formatWordMatrixTables(html: string) {
  let output = html;
  while (true) {
    const ranges = findHtmlTableRanges(output).sort((a, b) => a.end - a.start - (b.end - b.start));
    let replaced = false;
    for (const range of ranges) {
      const table = output.slice(range.start, range.end);
      const innerStart = table.indexOf('>') + 1;
      const innerEnd = table.toLowerCase().lastIndexOf('</table>');
      if (innerStart <= 0 || innerEnd < innerStart) continue;
      const rows = directTableParts(table.slice(innerStart, innerEnd), 'tr');
      if (rows.length !== 2) continue;
      const values = rows.map((row) => directTableParts(row, 'td').map(tableCellText));
      if (values.some((row) => row.length !== 2)) continue;
      const cells = values.flat();
      if (cells.some((cell) => !cell || cell.length > 32 || !/^[\p{L}\p{N}\s+−–.,()×\/-]+$/u.test(cell))) continue;
      const matrix = `[${values.map((row) => row.join(', ')).join('; ')}]`;
      output = `${output.slice(0, range.start)}${matrix}${output.slice(range.end)}`;
      replaced = true;
      break;
    }
    if (!replaced) break;
  }
  return output;
}

function parseXml(source: string): XmlNode {
  const root: XmlNode = { name: '#root', attrs: {}, children: [] };
  const stack: XmlNode[] = [root];
  const tokens = /<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const match of source.matchAll(tokens)) {
    const top = stack[stack.length - 1]!;
    if (match[5] !== undefined) {
      top.children.push({ name: '#text', attrs: {}, children: [], text: match[5] });
      continue;
    }
    if (!match[2]) continue;
    if (match[1]) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const attrs: Record<string, string> = {};
    for (const attr of (match[3] ?? '').matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs[attr[1]!] = decodeXml(attr[2] ?? attr[3] ?? '');
    }
    const node: XmlNode = { name: match[2], attrs, children: [] };
    top.children.push(node);
    if (!match[4]) stack.push(node);
  }
  return root;
}

const child = (node: XmlNode | undefined, name: string) => node?.children.find((item) => item.name === name);
const childrenNamed = (node: XmlNode | undefined, name: string) =>
  node?.children.filter((item) => item.name === name) ?? [];
const propVal = (node: XmlNode | undefined, prop: string, name: string) =>
  child(child(node, prop), name)?.attrs['m:val'];

function isBalanced(value: string) {
  let depth = 0;
  for (const char of value) {
    if (char === '(') depth += 1;
    else if (char === ')' && --depth < 0) return false;
  }
  return depth === 0;
}

function isAtomic(value: string) {
  if (/^[\p{L}\p{N},.%°′″'⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉…]+$/u.test(value)) return true;
  return /^[([{].*[)\]}]$/.test(value) && isBalanced(value.slice(1, -1));
}

// Word kadang menempelkan pangkat hanya ke ")" dari "(1+i)"; potongan yang tidak seimbang jangan dibungkus.
const wrap = (value: string) =>
  !value || [...value].length === 1 || isAtomic(value) || !isBalanced(value) ? value : `(${value})`;

function toScript(value: string, table: Record<string, string>) {
  const chars = [...value];
  return chars.length && chars.every((char) => table[char]) ? chars.map((char) => table[char]).join('') : null;
}

function superscript(base: string, sup: string) {
  if (!sup) return base;
  return `${wrap(base)}${toScript(sup, SUPERSCRIPT) ?? `^${wrap(sup)}`}`;
}

function subscript(base: string, sub: string) {
  if (!sub) return base;
  return `${base}${toScript(sub, SUBSCRIPT) ?? `_${wrap(sub)}`}`;
}

function convertChildren(node: XmlNode | undefined): string {
  return node ? node.children.map(convertMathNode).join('') : '';
}

const part = (node: XmlNode, name: string) => convertChildren(child(node, name)).trim();

function convertMathNode(node: XmlNode): string {
  switch (node.name) {
    case '#text':
      return '';
    case 'm:t':
    case 'w:t':
      return decodeXml(node.children.map((item) => item.text ?? '').join(''));
    case 'w:br':
    case 'm:br':
      return ' ';
    case 'm:f': {
      const num = part(node, 'm:num');
      const den = part(node, 'm:den');
      const fractionType = propVal(node, 'm:fPr', 'm:type') ?? 'bar';
      if (fractionType === 'lin' || fractionType === 'skw') return `${wrap(num)}/${wrap(den)}`;
      if (fractionType === 'noBar') return `\\genfrac{}{}{0pt}{}{${wrap(num)}}{${wrap(den)}}`;
      return `\\dfrac{${wrap(num)}}{${wrap(den)}}`;
    }
    case 'm:rad': {
      const degree = part(node, 'm:deg');
      const body = part(node, 'm:e');
      const symbol =
        degree === '3' ? '∛' : degree === '4' ? '∜' : degree ? `${toScript(degree, SUPERSCRIPT) ?? `(${degree})`}√` : '√';
      return `${symbol}${wrap(body)}`;
    }
    case 'm:sSup':
      return superscript(part(node, 'm:e'), part(node, 'm:sup'));
    case 'm:sSub':
      return subscript(part(node, 'm:e'), part(node, 'm:sub'));
    case 'm:sSubSup':
      return superscript(subscript(part(node, 'm:e'), part(node, 'm:sub')), part(node, 'm:sup'));
    case 'm:sPre':
      return `${subscript('', part(node, 'm:sub'))}${superscript('', part(node, 'm:sup'))}${part(node, 'm:e')}`;
    case 'm:d': {
      const begin = propVal(node, 'm:dPr', 'm:begChr') ?? '(';
      const end = propVal(node, 'm:dPr', 'm:endChr') ?? ')';
      const separator = propVal(node, 'm:dPr', 'm:sepChr') ?? '|';
      const items = childrenNamed(node, 'm:e').map((item) => convertChildren(item).trim());
      return `${begin}${items.join(separator === ',' ? ', ' : ` ${separator} `)}${end}`;
    }
    case 'm:nary': {
      const symbol = propVal(node, 'm:naryPr', 'm:chr') ?? '∫';
      const sub = part(node, 'm:sub');
      const sup = part(node, 'm:sup');
      const limits = `${sub ? `_${wrap(sub)}` : ''}${sup ? `^${wrap(sup)}` : ''}`;
      return `${symbol}${limits} ${part(node, 'm:e')}`.trim();
    }
    case 'm:func': {
      const name = part(node, 'm:fName');
      const arg = part(node, 'm:e');
      return isAtomic(arg) ? `${name} ${arg}` : `${name}(${arg})`;
    }
    case 'm:limLow':
      return `${part(node, 'm:e')}_${wrap(part(node, 'm:lim'))}`;
    case 'm:limUpp':
      return `${part(node, 'm:e')}^${wrap(part(node, 'm:lim'))}`;
    case 'm:acc': {
      const accent = propVal(node, 'm:accPr', 'm:chr') ?? '\u0302';
      return `${part(node, 'm:e')}${accent}`;
    }
    case 'm:bar': {
      const body = part(node, 'm:e');
      return [...body].length === 1 ? `${body}\u0305` : `‾(${body})`;
    }
    case 'm:groupChr': {
      const symbol = propVal(node, 'm:groupChrPr', 'm:chr');
      return symbol ? `${part(node, 'm:e')}${symbol}` : part(node, 'm:e');
    }
    case 'm:eqArr':
      return childrenNamed(node, 'm:e').map((item) => convertChildren(item).trim()).join('; ');
    case 'm:m':
      return `[${childrenNamed(node, 'm:mr')
        .map((row) => childrenNamed(row, 'm:e').map((item) => convertChildren(item).trim()).join(', '))
        .join('; ')}]`;
    default:
      // Properti (m:rPr, m:fPr, m:ctrlPr, w:rPr, ...) tidak berisi teks yang ditampilkan.
      if (/Pr$/.test(node.name)) return '';
      return convertChildren(node);
  }
}

function tidyMathText(value: string) {
  return value
    .replace(/\s*([=×÷+−±≈≠≤≥<>→⇒])\s*/g, ' $1 ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Ubah satu fragmen OMML menjadi daftar baris rumus (satu baris per m:oMath). */
export function ommlToText(fragment: string): string[] {
  const root = parseXml(fragment);
  const lines: string[] = [];
  const walk = (node: XmlNode) => {
    if (node.name === 'm:oMath') {
      const text = tidyMathText(convertChildren(node));
      if (text) lines.push(text);
      return;
    }
    node.children.forEach(walk);
  };
  walk(root);
  return lines;
}

function mathRun(lines: string[]) {
  if (!lines.length) return '';
  const body = lines
    .map((line, index) => `${index ? '<w:br/>' : ''}<w:t xml:space="preserve">${encodeXml(` ${line} `)}</w:t>`)
    .join('');
  return `<w:r>${body}</w:r>`;
}

const MATH_PARA = /<m:oMathPara\b[^>]*>[\s\S]*?<\/m:oMathPara>/g;
const MATH_INLINE = /<m:oMath\b[^>]*>[\s\S]*?<\/m:oMath>/g;
const VML_PICT = /<w:pict\b[^>]*>[\s\S]*?<\/w:pict>/g;

/** Tulis ulang XML dokumen Word: rumus → teks, garis horizontal → baris baru. */
export function rewriteWordXml(xml: string): { xml: string; equationCount: number } {
  let equationCount = 0;
  const replaceMath = (fragment: string) => {
    const lines = ommlToText(fragment);
    equationCount += lines.length;
    return mathRun(lines);
  };
  const output = xml
    .replace(MATH_PARA, replaceMath)
    .replace(MATH_INLINE, replaceMath)
    .replace(VML_PICT, (pict) => (/\bo:hr\s*=\s*"t"/.test(pict) ? '<w:br/>' : pict));
  return { xml: output, equationCount };
}

/** Siapkan buffer .docx untuk mammoth. Mengembalikan buffer asli bila tidak ada yang perlu diubah. */
export async function preprocessDocxBuffer(buffer: Buffer): Promise<{ buffer: Buffer; equationCount: number }> {
  const zip = await JSZip.loadAsync(buffer);
  const parts = Object.keys(zip.files).filter((name) =>
    /^word\/(?:document|footnotes|endnotes|header\d*|footer\d*)\.xml$/i.test(name),
  );

  let changed = false;
  let equationCount = 0;
  for (const name of parts) {
    const file = zip.file(name);
    if (!file) continue;
    const xml = await file.async('string');
    if (!/<m:oMath|o:hr\s*=\s*"t"/.test(xml)) continue;
    const rewritten = rewriteWordXml(xml);
    equationCount += rewritten.equationCount;
    if (rewritten.xml !== xml) {
      zip.file(name, rewritten.xml);
      changed = true;
    }
  }

  if (!changed) return { buffer, equationCount };
  const output = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  return { buffer: output, equationCount };
}
