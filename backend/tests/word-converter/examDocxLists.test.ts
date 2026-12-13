import { describe, expect, it } from 'vitest';
import { parseNestedListQuestions } from '../../src/utils/examDocxLists';

describe('parseNestedListQuestions', () => {
  it('parses unlabelled Word choices, split explanations, and answer cues', () => {
    const html = [
      '<ol><li>The athlete ran quickly.<ol><li>Quick</li><li>Quickly</li><li>Quicker</li><li>Quickest<ul><li>Pembahasan: Jawaban yang benar adalah quickly.</li></ul></li></ol></li></ol>',
      '<p>Kalimat: The athlete ran quickly to the finish.</p>',
      '<ol><li>Choose the correct conjunction.<ol><li>But</li><li>Because</li><li>Although</li><li>So<ul><li>Kata so merupakan conjunction yang menunjukkan akibat.</li></ul></li></ol></li></ol>',
      '<ol><li>Read the following dialogue!<ol><li>A</li><li>B</li><li>C</li><li>D<ul><li>Kesalahan terdapat pada bagian C.</li></ul></li></ol></li></ol>',
    ].join('');

    const questions = parseNestedListQuestions(html);

    expect(questions).toHaveLength(3);
    expect(questions[0]?.options[1]?.isCorrect).toBe(true);
    expect(questions[0]?.explanation).toContain('The athlete ran quickly');
    expect(questions[1]?.options[3]?.isCorrect).toBe(true);
    expect(questions[2]?.options[2]?.isCorrect).toBe(true);
  });

  it('leaves explicitly lettered options to the existing template parser', () => {
    const html = [1, 2, 3]
      .map((number) => `<ol><li>Question ${number}<ol><li>A. First</li><li>B. Second</li><li>C. Third</li></ol></li></ol>`)
      .join('');

    expect(parseNestedListQuestions(html)).toEqual([]);
  });
});
