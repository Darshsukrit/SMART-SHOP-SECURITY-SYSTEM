import { describe, it, expect } from 'vitest';
import { escapeCsvCell, buildCsv } from '../src/utils/csvExport.js';

describe('CSV Export & Formula Injection Protection', () => {
  it('10. Escapes dangerous spreadsheet formula prefixes (=, +, -, @)', () => {
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-2+3')).toBe(`"'-2+3"`);
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe(`"'@SUM(A1:A2)"`);
  });

  it('Builds valid RFC-4180 CSV with CRLF line endings', () => {
    const csv = buildCsv(['ID', 'Note'], [['EVT-1', 'Normal "door" check']]);
    expect(csv).toBe('"ID","Note"\r\n"EVT-1","Normal ""door"" check"');
  });
});
