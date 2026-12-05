import { describe, it, expect } from 'vitest';
import { toCsv } from '../lib/csv';

describe('toCsv', () => {
  it('escapes quotes, commas and newlines', () => {
    const csv = toCsv(['name', 'note'], [['Croissant, plain', 'he said "hi"'], ['Loaf', 'line\nbreak']]);

    expect(csv).toBe(
      'name,note\n"Croissant, plain","he said ""hi"""\nLoaf,"line\nbreak"'
    );
  });

  it('neutralises spreadsheet formula injection in text cells', () => {
    const csv = toCsv(
      ['value'],
      [
        ['=SUM(A1:A9)'],
        ['+442071234567'],
        ['-2+3'],
        ['@IMPORTDATA("https://evil.test")'],
        ['\tcmd'],
        ['\rcmd'],
      ]
    );

    expect(csv.split('\n')).toEqual([
      'value',
      "'=SUM(A1:A9)",
      "'+442071234567",
      "'-2+3",
      '"\'@IMPORTDATA(""https://evil.test"")"',
      "'\tcmd",
      '"\'\rcmd"',
    ]);
  });

  it('leaves numeric cells (including negatives) numeric', () => {
    const csv = toCsv(['delta'], [[-5], [0], [12.5]]);
    expect(csv).toBe('delta\n-5\n0\n12.5');
  });

  it('keeps ordinary text unchanged', () => {
    expect(toCsv(['name'], [['Golden Crust']])).toBe('name\nGolden Crust');
  });
});
