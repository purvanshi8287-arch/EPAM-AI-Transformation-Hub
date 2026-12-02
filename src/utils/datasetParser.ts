import * as XLSX from 'xlsx';
import type { EmployeeRecord, SkillKey } from '../types/hub';

export interface SpreadsheetParseResult {
  employees: EmployeeRecord[];
  warnings: string[];
  errors: string[];
}

const PII_COLUMN_PATTERNS = [
  /^email$/i,
  /^e-?mail/i,
  /^phone/i,
  /^mobile/i,
  /^ssn$/i,
  /^passport/i,
  /^address$/i,
  /^salary$/i,
  /^compensation$/i,
  /^full.?name$/i,
];

const VALID_PRACTICES: EmployeeRecord['practice'][] = [
  'Engineering',
  'DevOps / SRE',
  'Data & Analytics',
  'Quality Assurance',
  'Delivery Leadership',
];

function clampSkill(val: unknown, fallback = 3): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(5, Math.max(1, Math.round(num * 10) / 10));
}

function clampAvailability(val: unknown, fallback = 60): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(100, Math.max(0, Math.round(num)));
}

function normalizePractice(val: unknown): EmployeeRecord['practice'] {
  const str = String(val ?? '').trim().toLowerCase();
  if (str.includes('devops') || str.includes('sre') || str.includes('cloud')) return 'DevOps / SRE';
  if (str.includes('data') || str.includes('analytics')) return 'Data & Analytics';
  if (str.includes('qa') || str.includes('quality') || str.includes('test')) return 'Quality Assurance';
  if (str.includes('lead') || str.includes('delivery') || str.includes('pm') || str.includes('manager')) {
    return 'Delivery Leadership';
  }
  return 'Engineering';
}

function pickField(row: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const found = keys.find((k) => k.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === candidate);
    if (found !== undefined) return row[found];
  }
  return undefined;
}

export function parseWorkforceSpreadsheet(
  buffer: ArrayBuffer,
  fileName: string
): SpreadsheetParseResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!/\.(csv|xlsx|xls)$/i.test(fileName)) {
    return {
      employees: [],
      warnings,
      errors: ['Unsupported file type. Please upload an anonymised .csv, .xlsx, or .xls file.'],
    };
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array' });
  } catch {
    return {
      employees: [],
      warnings,
      errors: ['Could not parse spreadsheet. Verify the file is a valid CSV or Excel workbook.'],
    };
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { employees: [], warnings, errors: ['The uploaded workbook contains no worksheets.'] };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (rawRows.length === 0) {
    return {
      employees: [],
      warnings,
      errors: ['The uploaded sheet has no data rows. Download the anonymised sample template to inspect required columns.'],
    };
  }

  // Enforce anonymisation guardrails: detect and ignore any PII-named columns
  const headers = Object.keys(rawRows[0]);
  const piiHeaders = headers.filter((h) => PII_COLUMN_PATTERNS.some((rx) => rx.test(h.trim())));
  if (piiHeaders.length > 0) {
    warnings.push(
      `Ignored restricted PII-style column(s) (${piiHeaders.join(', ')}) to enforce the E02 non-confidential anonymisation boundary.`
    );
  }

  const employees: EmployeeRecord[] = [];
  let emailIdDetected = false;

  rawRows.forEach((row, index) => {
    const rawId = String(
      pickField(row, ['anonymisedid', 'employeeid', 'empid', 'id', 'staffid']) ?? `UPL-${101 + index}`
    ).trim();

    let safeId = rawId;
    if (/@/.test(rawId)) {
      emailIdDetected = true;
      safeId = `ANON-${101 + index}`;
    }

    const role = String(pickField(row, ['role', 'title', 'jobrole', 'designation']) ?? 'Software Engineer').trim();
    const practiceRaw = pickField(row, ['practice', 'department', 'function', 'unit']);
    const practice = VALID_PRACTICES.includes(practiceRaw as EmployeeRecord['practice'])
      ? (practiceRaw as EmployeeRecord['practice'])
      : normalizePractice(practiceRaw ?? role);

    const availabilityPct = clampAvailability(
      pickField(row, ['availabilitypct', 'availability', 'benchpct', 'available'])
    );

    const skills: Record<SkillKey, number> = {
      genai: clampSkill(pickField(row, ['genai', 'genaiscore', 'aiengineering', 'ai']), 2),
      cloudAIOps: clampSkill(pickField(row, ['cloudaiops', 'cloud', 'devops', 'sre']), 3),
      dataLineage: clampSkill(pickField(row, ['datalineage', 'data', 'dataengineering']), 3),
      qaValidation: clampSkill(pickField(row, ['qavalidation', 'qa', 'testing', 'quality']), 3),
      outcomeDelivery: clampSkill(pickField(row, ['outcomedelivery', 'delivery', 'estimation', 'agile']), 3),
    };

    const techRaw = String(pickField(row, ['primarytech', 'skills', 'techstack', 'stack']) ?? 'Python, Cloud').trim();
    const primaryTech = techRaw
      .split(/[,;|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);

    employees.push({
      id: `upl-${Date.now()}-${index}`,
      anonymisedId: safeId,
      role: role || 'Software Engineer',
      practice,
      availabilityPct,
      skills,
      primaryTech: primaryTech.length > 0 ? primaryTech : ['Cloud', 'Engineering'],
      origin: 'Uploaded CSV/Excel',
    });
  });

  if (emailIdDetected) {
    warnings.push(
      'Email-like identifiers were automatically replaced with ANON-### codes to preserve strict anonymisation.'
    );
  }

  return { employees, warnings, errors };
}

export function exportWorkforceTemplateBuffer(
  employees: EmployeeRecord[],
  format: 'csv' | 'xlsx'
): Uint8Array {
  const rows = employees.map((e) => ({
    Anonymised_ID: e.anonymisedId,
    Role: e.role,
    Practice: e.practice,
    Availability_Pct: e.availabilityPct,
    GenAI: e.skills.genai,
    Cloud_AIOps: e.skills.cloudAIOps,
    Data_Lineage: e.skills.dataLineage,
    QA_Validation: e.skills.qaValidation,
    Outcome_Delivery: e.skills.outcomeDelivery,
    Primary_Tech: e.primaryTech.join('; '),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Anonymised_Workforce');

  if (format === 'csv') {
    const csvString = XLSX.utils.sheet_to_csv(worksheet);
    return new TextEncoder().encode(csvString);
  }

  const out = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(out);
}
