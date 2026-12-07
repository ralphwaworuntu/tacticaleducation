import { Fragment } from "react";
import { cn } from "@/utils/cn";

type MatrixDisplay = "inline" | "block";
type Segment =
  | { kind: "text"; value: string }
  | { kind: "matrix"; cells: [string, string, string, string] };

const MATRIX_PATTERN =
  /\[\s*([^,;\]]+?)\s*,\s*([^;\]]+?)\s*;\s*([^,;\]]+?)\s*,\s*([^\]]+?)\s*\]/g;

type FractionPart =
  | { kind: "text"; value: string }
  | { kind: "fraction"; numerator: string; denominator: string; bar: boolean };

function readBraceGroup(text: string, start: number) {
  if (text[start] !== "{") return null;
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    if (text[index] === "{") depth += 1;
    if (text[index] === "}") {
      depth -= 1;
      if (depth === 0)
        return { value: text.slice(start + 1, index), end: index + 1 };
    }
  }
  return null;
}

function readFraction(text: string, start: number) {
  const command = text.startsWith("\\genfrac", start)
    ? "genfrac"
    : text.startsWith("\\dfrac", start)
      ? "dfrac"
      : text.startsWith("\\frac", start)
        ? "frac"
        : null;
  if (!command) return null;

  let cursor =
    start +
    (command === "genfrac"
      ? "\\genfrac".length
      : command === "dfrac"
        ? "\\dfrac".length
        : "\\frac".length);
  const groups: string[] = [];
  const groupCount = command === "genfrac" ? 6 : 2;
  for (let index = 0; index < groupCount; index += 1) {
    while (/\s/.test(text[cursor] ?? "")) cursor += 1;
    const group = readBraceGroup(text, cursor);
    if (!group) return null;
    groups.push(group.value);
    cursor = group.end;
  }

  return {
    numerator: groups[groupCount - 2] ?? "",
    denominator: groups[groupCount - 1] ?? "",
    bar: command !== "genfrac",
    end: cursor,
  };
}

function splitFractions(text: string): FractionPart[] {
  const parts: FractionPart[] = [];
  let lastIndex = 0;
  let index = 0;
  while (index < text.length) {
    const fraction = readFraction(text, index);
    if (!fraction) {
      index += 1;
      continue;
    }
    if (index > lastIndex)
      parts.push({ kind: "text", value: text.slice(lastIndex, index) });
    parts.push({
      kind: "fraction",
      numerator: fraction.numerator,
      denominator: fraction.denominator,
      bar: fraction.bar,
    });
    index = fraction.end;
    lastIndex = index;
  }
  if (lastIndex < text.length)
    parts.push({ kind: "text", value: text.slice(lastIndex) });
  return parts.length ? parts : [{ kind: "text", value: text }];
}

function renderTextWithFractions(text: string, keyPrefix: string) {
  return splitFractions(text).map((part, index) => {
    if (part.kind === "text")
      return (
        <Fragment key={`${keyPrefix}-text-${index}`}>{part.value}</Fragment>
      );
    return (
      <span
        key={`${keyPrefix}-fraction-${index}`}
        role="img"
        aria-label={`${part.numerator} per ${part.denominator}`}
        className="mx-0.5 inline-grid grid-rows-2 text-center leading-none align-middle"
      >
        <span className="px-1 pb-0.5">
          {renderTextWithFractions(part.numerator, `${keyPrefix}-${index}-num`)}
        </span>
        <span
          className={cn("px-1 pt-0.5", part.bar && "border-t border-current")}
        >
          {renderTextWithFractions(
            part.denominator,
            `${keyPrefix}-${index}-den`,
          )}
        </span>
      </span>
    );
  });
}

function splitMatrices(text: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(MATRIX_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex)
      segments.push({ kind: "text", value: text.slice(lastIndex, index) });
    const cells = match.slice(1, 5).map((cell) => cell?.trim() ?? "") as [
      string,
      string,
      string,
      string,
    ];
    segments.push({ kind: "matrix", cells });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length)
    segments.push({ kind: "text", value: text.slice(lastIndex) });
  return segments.length ? segments : [{ kind: "text", value: text }];
}

export function ExamMathText({
  text,
  matrixDisplay = "inline",
  className,
}: {
  text: string;
  matrixDisplay?: MatrixDisplay;
  className?: string;
}) {
  const segments = splitMatrices(text);
  const Container = matrixDisplay === "block" ? "div" : "span";
  return (
    <Container
      className={cn(
        "whitespace-pre-wrap break-words",
        matrixDisplay === "block" && "block w-full",
        className,
      )}
    >
      {segments.map((segment, index) => {
        if (segment.kind === "text")
          return (
            <Fragment key={index}>
              {renderTextWithFractions(segment.value, `segment-${index}`)}
            </Fragment>
          );
        return (
          <span
            key={index}
            role="img"
            aria-label={`Matriks ${segment.cells[0]}, ${segment.cells[1]}; ${segment.cells[2]}, ${segment.cells[3]}`}
            className={cn(
              "exam-math-matrix text-center font-semibold leading-7 text-slate-900",
              matrixDisplay === "inline"
                ? "mx-1 my-1 min-w-[13.5rem] align-middle"
                : "exam-math-matrix-block my-2",
            )}
          >
            {segment.cells.map((cell, cellIndex) => (
              <span key={cellIndex} className="min-w-7 whitespace-nowrap">
                {renderTextWithFractions(
                  cell,
                  `matrix-${index}-cell-${cellIndex}`,
                )}
              </span>
            ))}
          </span>
        );
      })}
    </Container>
  );
}
