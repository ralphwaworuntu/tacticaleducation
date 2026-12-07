import { describe, expect, it } from 'vitest';
import { formatWordMatrixTables, ommlToText, rewriteWordXml } from '../../src/utils/wordMath.js';

const run = (text: string) => `<m:r><m:t>${text}</m:t></m:r>`;
const frac = (num: string, den: string, type?: string) =>
  `<m:f><m:fPr>${type ? `<m:type m:val="${type}"/>` : ''}<m:ctrlPr/></m:fPr><m:num>${num}</m:num><m:den>${den}</m:den></m:f>`;
const sup = (base: string, power: string) => `<m:sSup><m:e>${base}</m:e><m:sup>${power}</m:sup></m:sSup>`;
const math = (body: string) => `<m:oMath>${body}</m:oMath>`;

describe('ommlToText', () => {
  it('mempertahankan pecahan bertingkat sebagai penanda CSV yang bisa dirender web', () => {
    expect(ommlToText(math(`${frac(run('4'), run('8'))}${run('=')}${frac(run('x'), run('14'))}`))).toEqual([
      '\\dfrac{4}{8} = \\dfrac{x}{14}',
    ]);
  });

  it('mempertahankan pecahan linear sesuai format Word', () => {
    expect(ommlToText(math(frac(run('4'), run('5'), 'lin')))).toEqual(['4/5']);
    expect(ommlToText(math(frac(run('2'), run('3'), 'skw')))).toEqual(['2/3']);
  });

  it('mempertahankan pecahan bertingkat tanpa garis', () => {
    expect(ommlToText(math(frac(run('3'), run('7'), 'noBar')))).toEqual(['\\genfrac{}{}{0pt}{}{3}{7}']);
  });

  it('mengubah akar dan pangkat', () => {
    const radical = `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${sup(run('28'), run('2'))}${run('+')}${sup(run('21'), run('2'))}</m:e></m:rad>`;
    expect(ommlToText(math(`${radical}${run('=35')}`))).toEqual(['√(28² + 21²) = 35']);
  });

  it('memberi kurung pada pembilang majemuk dan subskrip', () => {
    const sub = `<m:sSub><m:e>${run('waktu')}</m:e><m:sub>${run('1')}</m:sub></m:sSub>`;
    expect(ommlToText(math(`${frac(run('x+1'), run('2'))}${run('×')}${sub}`))).toEqual([
      '\\dfrac{(x + 1)}{2} × waktu₁',
    ]);
  });

  it('tidak menambah kurung saat pangkat menempel pada ")"', () => {
    expect(ommlToText(math(`${run('M=Mo(1+i')}${sup(run(')'), run('n'))}`))).toEqual(['M = Mo(1 + i)ⁿ']);
  });

  it('memisahkan beberapa rumus dalam satu oMathPara', () => {
    expect(ommlToText(`<m:oMathPara>${math(run('6×10=12×x'))}${math(run('x=5'))}</m:oMathPara>`)).toEqual([
      '6 × 10 = 12 × x',
      'x = 5',
    ]);
  });
});

describe('rewriteWordXml', () => {
  it('mengganti rumus dengan run teks dan garis horizontal dengan baris baru', () => {
    const xml =
      '<w:p><w:r><w:t>Jawab:</w:t></w:r>' +
      math(frac(run('1'), run('2'))) +
      '<w:r><w:pict><v:rect o:hr="t" o:hrstd="t"/></w:pict></w:r><w:r><w:t>19.</w:t></w:r></w:p>';
    const result = rewriteWordXml(xml);
    expect(result.equationCount).toBe(1);
    expect(result.xml).not.toContain('m:oMath');
    expect(result.xml).toContain('<w:t xml:space="preserve"> \\dfrac{1}{2} </w:t>');
    expect(result.xml).toContain('<w:r><w:br/></w:r>');
  });

  it('membiarkan gambar VML biasa', () => {
    const xml = '<w:r><w:pict><v:shape><v:imagedata r:id="rId5"/></v:shape></w:pict></w:r>';
    expect(rewriteWordXml(xml).xml).toBe(xml);
  });
});

describe('formatWordMatrixTables', () => {
  it('meringkas tabel matriks 2×2 bersarang menjadi satu baris', () => {
    const matrix = (a: string, b: string, c: string, d: string) =>
      `<table><tr><td><p>${a}</p></td><td><p>${b}</p></td></tr><tr><td><p>${c}</p></td><td><p>${d}</p></td></tr></table>`;
    const html = `<p>A =</p><table><tr><td>${matrix('4', '−2', '3', '5')}</td><td><p>dan B =</p></td><td>${matrix('1', '6', '−2', '3')}</td></tr></table>`;
    expect(formatWordMatrixTables(html)).toContain('[4, −2; 3, 5]');
    expect(formatWordMatrixTables(html)).toContain('[1, 6; −2, 3]');
  });

  it('memformat matriks opsi tanpa mengubah tabel biasa', () => {
    const html = '<table><tr><td>A.</td><td><table><tr><td>5</td><td>4</td></tr><tr><td>1</td><td>8</td></tr></table></td></tr></table>';
    expect(formatWordMatrixTables(html)).toContain('[5, 4; 1, 8]');
    expect(formatWordMatrixTables('<table><tr><td>nama</td><td>email</td></tr></table>')).toContain('<table>');
  });
});
