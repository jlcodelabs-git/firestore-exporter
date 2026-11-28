import { saveAs } from 'file-saver';
import { FirestoreRow } from '../hooks/useFirestore';

export const getColumns = (rows: FirestoreRow[]): string[] =>
  Array.from(new Set(rows.flatMap(row => Object.keys(row.fields))));

export const formatValue = (value: unknown): string => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    try { return JSON.stringify(value) ?? ''; } catch { return String(value); }
  }
  return String(value);
};

const csvCell = (value: unknown): string => {
  const text = formatValue(value);
  return `"${text.replace(/"/g, '""')}"`;
};

export const buildCSV = (rows: FirestoreRow[]): string => {
  const columns = getColumns(rows);
  return [
    ['Document ID', ...columns].map(csvCell).join(','),
    ...rows.map(row => [row.id, ...columns.map(column => row.fields[column])].map(csvCell).join(',')),
  ].join('\r\n');
};

export const exportToCSV = (data: FirestoreRow[], filename: string) => {
  const blob = new Blob(['\uFEFF', buildCSV(data)], { type: 'text/csv;charset=utf-8' });
  saveAs(blob, filename);
};
