import type { ParsedOption, ParsedQuestion } from './examImport';
import { serializeWordTable } from './wordTableMarkup';

type HtmlChild = HtmlNode | string;
type HtmlNode = {
  tag: string;
  attrs: Record<string, string>;
  children: HtmlChild[];
  parent: HtmlNode | null;
};

type QuestionList = {
  optionsList: HtmlNode;
  questionItem: HtmlNode;
  optionItems: HtmlNode[];
  rootIndex: number;
};

const SELF_CLOSING_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const PREAMBLE_HINT = /(?:read the following dialogue|which combination is correct|untuk soal nomor\s+\d+|\b(?:Keanu|Bagas|Dina|Rani)\s*:)/i;
const EXPLICIT_OPTION_LABEL = /^(?:\([A-E]\)|[A-E][.)])\s+\S/i;

function decodeEntities(value: string) {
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

function parseHtmlFragment(html: string): HtmlNode {
  const root: HtmlNode = { tag: '#root', attrs: {}, children: [], parent: null };
  const stack = [root];
  const tokens = html.match(/<!--[\s\S]*?-->|<![^>]*>|<[^>]+>|[^<]+/g) ?? [];

  for (const token of tokens) {
    if (token.startsWith('<!--') || token.startsWith('<!')) continue;
    if (!token.startsWith('<')) {
      stack[stack.length - 1]!.children.push(decodeEntities(token));
      continue;
    }

    const closing = /^<\//.test(token);
    const tag = token.match(/^<\/?\s*([\w:-]+)/)?.[1]?.toLowerCase();
    if (!tag) continue;
    if (closing) {
      for (let index = stack.length - 1; index > 0; index -= 1) {
        if (stack[index]!.tag === tag) {
          stack.length = index;
          break;
        }
      }
      continue;
    }

    const attrs: Record<string, string> = {};
    for (const match of token.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs[match[1]!.toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? '');
    }
    const parent = stack[stack.length - 1]!;
    const node: HtmlNode = { tag, attrs, children: [], parent };
    parent.children.push(node);
    if (!SELF_CLOSING_TAGS.has(tag) && !/\/\s*>$/.test(token)) stack.push(node);
  }

  return root;
}

function elementChildren(node: HtmlNode, tag?: string): HtmlNode[] {
  return node.children.filter(
    (child): child is HtmlNode => typeof child !== 'string' && (!tag || child.tag === tag),
  );
}

function textContent(node: HtmlNode, skipLists = false): string {
  if (node.tag === 'img') {
    const marker = node.attrs.src?.match(/^word-image:\/\/(\d+)$/i);
    return marker ? ` [[WORD_IMAGE:${marker[1]}]] ` : '';
  }
  if (node.tag === 'table') {
    const rows = allNodes(node)
      .filter((child) => child.tag === 'tr')
      .map((row) => elementChildren(row).filter((cell) => cell.tag === 'td' || cell.tag === 'th').map((cell) => textContent(cell)));
    const markdown = serializeWordTable(rows);
    return markdown ? `\n\n${markdown}\n\n` : '';
  }
  return node.children
    .map((child) => {
      if (typeof child === 'string') return child;
      if (skipLists && (child.tag === 'ol' || child.tag === 'ul')) return '';
      if (child.tag === 'br') return '\n';
      return textContent(child, skipLists);
    })
    .join('');
}

function directText(node: HtmlNode) {
  return textContent(node, true)
    .replace(/[\u2000-\u200b\u202f\u205f\u3000]/g, ' ')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function allNodes(node: HtmlNode): HtmlNode[] {
  return [node, ...elementChildren(node).flatMap(allNodes)];
}

function childListItems(node: HtmlNode) {
  return elementChildren(node, 'li');
}

function topLevelChild(node: HtmlNode, root: HtmlNode) {
  let current = node;
  while (current.parent && current.parent !== root) current = current.parent;
  return current;
}

function normalizeText(value: string) {
  return value
    .replace(/\u00a0/g, ' ')
    .replace(/[\u2000-\u200b\u202f\u205f\u3000]/g, ' ')
    .replace(/[\uF0B7\u2022]/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function normalizeAnswer(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function findAnswerIndex(prompt: string, explanation: string, options: ParsedOption[]) {
  const normalizedExplanation = normalizeAnswer(explanation);
  const choiceTexts = options.map((option) => normalizeAnswer(option.label));
  const indexedMatch = explanation.match(/(?:kesalahan|jawaban(?: yang benar| yang tepat)?)\s+(?:terdapat|ada)?\s*(?:pada\s*)?(?:bagian|opsi)\s*([A-E])\b/i);
  if (indexedMatch?.[1]) {
    const index = indexedMatch[1].toUpperCase().charCodeAt(0) - 65;
    if (index >= 0 && index < options.length) return index;
  }

  if (/akibat|sebab-akibat|hasil/.test(normalizedExplanation)) {
    const so = choiceTexts.findIndex((choice) => choice === 'so');
    if (so >= 0) return so;
  }
  if (/pertentangan|kontras/.test(normalizedExplanation)) {
    const although = choiceTexts.findIndex((choice) => choice === 'although');
    if (although >= 0) return although;
  }
  if (/durasi|lamanya suatu aktivitas/.test(normalizedExplanation)) {
    const forIndex = choiceTexts.findIndex((choice) => choice === 'for');
    if (forIndex >= 0) return forIndex;
  }

  const targets: string[] = [];
  const targetPatterns = [
    /(?:jawaban(?:nya)?(?:\s+(?:yang\s+)?(?:benar|tepat))?|kata\s+(?:yang\s+)?tepat)\s*(?:adalah|[:：])\s*([^.!?\n]+)/gi,
    /(?:kalimat|contoh)\s*[:：]\s*([^.!?\n]+)/gi,
    /(?:menggunakan|sehingga\s+(?:menjadi|menggunakan)|berubah\s+menjadi|yaitu)\s+([^.;\n]+)/gi,
    /\b(?:jadi|maka)\s+([^.!?\n]+)/gi,
  ];
  for (const pattern of targetPatterns) {
    for (const match of explanation.matchAll(pattern)) {
      if (match[1]?.trim()) targets.push(match[1].trim());
    }
  }

  // A choice named as a definition is a strong cue. Require a definition verb, not merely "X adalah Y"
  // (which can describe a wrong alternative, e.g. "the past form of meet is met").
  for (const option of options) {
    const label = option.label.trim();
    if (label.length < 2 || /^[A-D]$/i.test(label)) continue;
    const normalizedLabel = normalizeAnswer(label);
    let labelPosition = normalizedExplanation.indexOf(normalizedLabel);
    while (labelPosition >= 0) {
      const preceding = normalizedExplanation.slice(Math.max(0, labelPosition - 36), labelPosition);
      const following = normalizedExplanation.slice(labelPosition + normalizedLabel.length).trimStart();
      if (
        (!preceding || /(?:kata(?:\s+sambung)?|jawaban|jadi|conjunction|preposition|pembahasan)\s*$/.test(preceding)) &&
        /^(?:merupakan|digunakan|menunjukkan|berarti)\b/.test(following)
      ) {
        return options.indexOf(option);
      }
      labelPosition = normalizedExplanation.indexOf(normalizedLabel, labelPosition + normalizedLabel.length);
    }
  }

  for (const target of targets) {
    const normalizedTarget = normalizeAnswer(target);
    const matches = choiceTexts
      .map((choice, index) => ({ choice, index }))
      .filter(({ choice }) => choice.length >= 2 && normalizedTarget.includes(choice))
      .sort((a, b) => b.choice.length - a.choice.length);
    if (matches.length) return matches[0]!.index;
  }

  // Multi-part answers are often stated as a sequence of separate grammar facts.
  const assertedSequence = [...explanation.matchAll(/(?:menjadi|yaitu)\s+([a-z]+)\b/gi)]
    .map((match) => normalizeAnswer(match[1] ?? ''))
    .filter((term) => term.length >= 3)
    .join(' ');
  if (assertedSequence) {
    const sequenceIndex = choiceTexts.findIndex((choice) => choice.includes(assertedSequence));
    if (sequenceIndex >= 0) return sequenceIndex;
  }

  const facts = normalizeAnswer(explanation);
  const combinationMatches = choiceTexts
    .map((choice, index) => ({ choice, index }))
    .filter(({ choice }) => {
      const words = choice.split(' ').filter((word) => word.length >= 3);
      if (words.length < 2) return false;
      let position = -1;
      for (const word of words) {
        position = facts.indexOf(word, position + 1);
        if (position < 0) return false;
      }
      return true;
    })
    .sort((a, b) => b.choice.length - a.choice.length);
  if (combinationMatches.length === 1) return combinationMatches[0]!.index;

  // In error-identification items, the explanation names the incorrect word while the prompt labels it (A)–(D).
  if (/bukan\s+[a-z]+/i.test(explanation)) {
    const rejectedWord = explanation.match(/bukan\s+([a-z]+)/i)?.[1]?.toLowerCase();
    if (rejectedWord) {
      const markedSegments = [...prompt.matchAll(/([^.!?;]*?)\(([A-D])\)\s*([a-z]+)/gi)];
      for (const match of markedSegments) {
        const context = normalizeAnswer(match[1] ?? '');
        const word = (match[3] ?? '').toLowerCase();
        if (
          word === rejectedWord &&
          context.length > 3 &&
          normalizedExplanation.includes(context)
        ) {
          const index = match[2]!.toUpperCase().charCodeAt(0) - 65;
          if (index < options.length) return index;
        }
      }
    }
  }

  // A corrected sample sentence or an explicitly endorsed option can be quoted in the explanation.
  for (const [index, choice] of choiceTexts.entries()) {
    if (choice.length < 5) continue;
    const position = normalizedExplanation.indexOf(choice);
    if (position < 0) continue;
    const nearby = normalizedExplanation.slice(position, position + choice.length + 180);
    if (/\bsesuai\b|\bcorrect\b|\btepat\b/.test(nearby)) return index;
  }

  // Use tense names only when the options contain one unambiguous matching construction.
  const tensePatterns: Array<[RegExp, RegExp]> = [
    [/future continuous/i, /^will be \w+ing$/],
    [/past continuous/i, /^(?:was|were) \w+ing$/],
    [/present continuous/i, /^(?:am|is|are) \w+ing$/],
    [/present perfect/i, /^(?:has|have) \w+ed$|^(?:has|have) \w+en$/],
  ];
  for (const [hint, answerPattern] of tensePatterns) {
    if (!hint.test(explanation)) continue;
    const matches = choiceTexts
      .map((choice, index) => ({ choice, index }))
      .filter(({ choice }) => answerPattern.test(choice));
    if (matches.length === 1) return matches[0]!.index;
  }

  // Catch a plain answer letter when the choices themselves are A–D.
  if (/kesalahan\s+terdapat\s+pada\s+bagian\s+[A-D]/i.test(explanation)) {
    const letter = explanation.match(/kesalahan\s+terdapat\s+pada\s+bagian\s+([A-D])/i)?.[1]?.toUpperCase();
    if (letter) return letter.charCodeAt(0) - 65;
  }

  return -1;
}

function isPreamble(value: string) {
  return PREAMBLE_HINT.test(value);
}

/** Parses unlabelled answer choices stored as nested Word lists (question list → option list). */
export function parseNestedListQuestions(html: string): ParsedQuestion[] {
  const root = parseHtmlFragment(html);
  const rootChildren = elementChildren(root);
  const rootIndexByNode = new Map(rootChildren.map((node, index) => [node, index]));
  const questionLists: QuestionList[] = [];

  for (const node of allNodes(root)) {
    if (node.tag !== 'ol') continue;
    const optionItems = childListItems(node);
    if (optionItems.length < 2 || optionItems.length > 5) continue;
    if (optionItems.some((item) => elementChildren(item, 'ol').length > 0)) continue;
    if (optionItems.filter((item) => directText(item)).length < 2) continue;
    if (optionItems.some((item) => EXPLICIT_OPTION_LABEL.test(directText(item)))) continue;
    const questionItem = node.parent;
    if (!questionItem || questionItem.tag !== 'li') continue;
    const rootNode = topLevelChild(node, root);
    const rootIndex = rootIndexByNode.get(rootNode);
    if (rootIndex === undefined) continue;
    questionLists.push({ optionsList: node, questionItem, optionItems, rootIndex });
  }

  if (questionLists.length < 3) return [];

  const questions = questionLists.map((entry, index) => {
    const followingQuestion = questionLists[index + 1];
    const ownPrompt = directText(entry.questionItem);
    const preambleStart = index === 0 ? 0 : questionLists[index - 1]!.rootIndex + 1;
    const preamble = rootChildren
      .slice(preambleStart, entry.rootIndex)
      .map((node) => textContent(node))
      .filter((text) => isPreamble(text))
      .map(normalizeText)
      .filter(Boolean);
    const prompt = normalizeText([...preamble, ownPrompt].filter(Boolean).join('\n'));

    const options = entry.optionItems.map((item) => ({
      label: directText(item),
      imageUrl: null,
      isCorrect: false,
    }));

    const finalOption = entry.optionItems[entry.optionItems.length - 1]!;
    const embeddedExplanation = elementChildren(finalOption, 'ul')
      .map((list) => textContent(list))
      .filter(Boolean)
      .join('\n');

    let siblingExplanation = '';
    const questionSiblings = entry.questionItem.parent ? elementChildren(entry.questionItem.parent) : [];
    const questionSiblingIndex = questionSiblings.indexOf(entry.questionItem);
    for (const sibling of questionSiblings.slice(questionSiblingIndex + 1)) {
      const belongsToNextQuestion = followingQuestion && allNodes(sibling).includes(followingQuestion.optionsList);
      if (belongsToNextQuestion) break;
      const text = textContent(sibling);
      if (text) siblingExplanation += `\n${text}`;
    }

    const nextDifferentRootIndex = questionLists
      .slice(index + 1)
      .find((next) => next.rootIndex > entry.rootIndex)?.rootIndex;
    const siblingEnd = nextDifferentRootIndex ?? rootChildren.length;
    const outsideExplanation = followingQuestion?.rootIndex === entry.rootIndex
      ? ''
      : rootChildren
          .slice(entry.rootIndex + 1, siblingEnd)
          .map((node) => textContent(node))
          .filter((text) => text && !isPreamble(text))
          .join('\n');

    const explanation = normalizeText([embeddedExplanation, siblingExplanation, outsideExplanation].filter(Boolean).join('\n'));
    const parsedOptions: ParsedOption[] = options.map(({ label, imageUrl, isCorrect }) => ({ label, imageUrl, isCorrect }));
    const correctIndex = findAnswerIndex(prompt, explanation, parsedOptions);
    if (correctIndex >= 0 && parsedOptions[correctIndex]) parsedOptions[correctIndex]!.isCorrect = true;

    return {
      prompt: prompt || `Soal ${index + 1}`,
      explanation,
      order: index + 1,
      options: parsedOptions,
    } satisfies ParsedQuestion;
  });

  return questions;
}
