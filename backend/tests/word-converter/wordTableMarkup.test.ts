import { describe, expect, it } from 'vitest';
import { parseNestedListQuestions } from '../../src/utils/examDocxLists';
import { replaceHtmlTablesWithMarkdown, serializeWordTable } from '../../src/utils/wordTableMarkup';
import { parseExamContentBlocks } from '../../../frontend/src/utils/examTables';

const markdownTable = [
  '| Preposition | Penggunaan | Contoh |',
  '| --- | --- | --- |',
  '| For | Durasi | For 20 years |',
  '| Since | Titik awal | Since 2006 |',
].join('\n');

describe('Word table preservation', () => {
  it('serializes table headers, rows, entities, and literal pipes safely', () => {
    expect(serializeWordTable([
      ['<strong>Jenis</strong>', 'Contoh'],
      ['A &amp; B', 'x | y'],
    ])).toBe(['| Jenis | Contoh |', '| --- | --- |', '| A & B | x \\| y |'].join('\n'));
  });

  it('converts Mammoth table HTML to a delimited table block', () => {
    const html = '<p>Info</p><table><tr><th>Kolom 1</th><th>Kolom 2</th></tr><tr><td>A</td><td>B</td></tr></table><p>Penutup</p>';
    const converted = replaceHtmlTablesWithMarkdown(html);

    expect(converted).toContain('| Kolom 1 | Kolom 2 |\n| --- | --- |\n| A | B |');
    expect(converted).toContain('\n\n| Kolom 1');
    expect(converted).toContain('| A | B |\n\n');
  });

  it('keeps a one-column Word table renderable', () => {
    expect(serializeWordTable([['Note'], ['Read the question carefully.']])).toBe(
      '| Note |\n| --- |\n| Read the question carefully. |',
    );
  });

  it('preserves tables independently in the prompt, an option, and the explanation', () => {
    const html = [
      `<ol><li>Compare these forms: <table><tr><th>Base</th><th>Past</th></tr><tr><td>go</td><td>went</td></tr></table><ol><li>Wrong</li><li>Correct</li><li>Maybe</li></ol></li></ol>`,
      `<ol><li>Choose the accurate set.<ol><li><table><tr><th>Word</th><th>Meaning</th></tr><tr><td>For</td><td>Duration</td></tr></table></li><li>Since 2006</li><li>During class</li><li>From Monday<ul><li>Correct answer: Since.</li></ul></li></ol></li></ol>`,
      `<ol><li>Which one is right?<ol><li>A</li><li>B</li><li>C</li><li>D<ul><li>Use this guide:<table><tr><th>Preposition</th><th>Usage</th><th>Example</th></tr><tr><td>For</td><td>Duration</td><td>For 20 years</td></tr><tr><td>Since</td><td>Starting point</td><td>Since 2006</td></tr></table></li></ul></li></ol></li></ol>`,
    ].join('');

    const questions = parseNestedListQuestions(html);

    expect(questions).toHaveLength(3);
    expect(questions[0]?.prompt).toContain('| Base | Past |');
    expect(questions[1]?.options[0]?.label).toContain('| Word | Meaning |');
    expect(questions[2]?.explanation).toContain('| Preposition | Usage | Example |');
    expect(questions[2]?.explanation).toContain('| Since | Starting point | Since 2006 |');
  });

  it('recognizes Markdown tables for the frontend table renderer, including escaped pipes', () => {
    const blocks = parseExamContentBlocks(
      `Before the table\n\n| Term | Usage |\n| --- | --- |\n| For | Duration |\n| A \\| B | Example |\n\nAfter the table`,
    );

    expect(blocks).toEqual([
      { kind: 'text', value: 'Before the table\n' },
      {
        kind: 'table',
        headers: ['Term', 'Usage'],
        rows: [['For', 'Duration'], ['A | B', 'Example']],
      },
      { kind: 'text', value: '\nAfter the table' },
    ]);
  });

  it('keeps all four rows from question 8 in the render-ready table model', () => {
    const explanation = [
      'Perhatikan perbedaannya:',
      '',
      '| Preposition | Penggunaan | Contoh |',
      '| --- | --- | --- |',
      '| For | Durasi | For 20 years |',
      '| Since | Titik awal | Since 2006 |',
      '| During | Selama suatu periode/peristiwa | During the meeting |',
      '| From | Menunjukkan titik awal, sering berpasangan dengan to/until | From Monday to Friday |',
    ].join('\n');
    const table = parseExamContentBlocks(explanation).find((block) => block.kind === 'table');

    expect(table).toEqual({
      kind: 'table',
      headers: ['Preposition', 'Penggunaan', 'Contoh'],
      rows: [
        ['For', 'Durasi', 'For 20 years'],
        ['Since', 'Titik awal', 'Since 2006'],
        ['During', 'Selama suatu periode/peristiwa', 'During the meeting'],
        ['From', 'Menunjukkan titik awal, sering berpasangan dengan to/until', 'From Monday to Friday'],
      ],
    });
  });
});
