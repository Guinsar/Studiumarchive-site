import { describe, expect, it } from 'vitest';
import { toCsv } from './citations';

describe('bibliography spreadsheet safety', () => {
  it.each(['=1+1', '+SUM(1)', '-1+1', '@SUM(1)', '  =1+1', '\t=1+1', '\r=1+1', '\n=1+1'])('neutralizes %j', (title) => {
    expect(toCsv([{ id: 'doc', title }])).toContain(`"'${title}"`);
  });
  it('neutralizes formulas in every exported text field', () => {
    const csv = toCsv([{ id: 'doc', title: '=1', authorName: '+1', institution: '-1', domain: '@1', level: '=2' }]);
    for (const value of ['=1', '+1', '-1', '@1', '=2']) expect(csv).toContain(`"'${value}"`);
  });
  it('keeps ordinary titles and correctly escapes quotes', () => {
    expect(toCsv([{ id: 'doc', title: 'Droit "civil"' }])).toContain('"Droit ""civil"""');
  });
});