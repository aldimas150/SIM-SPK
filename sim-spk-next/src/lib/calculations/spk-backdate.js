import { serial, date } from './spk-metrics.js';
import { rankBackdateTables } from './backdate-ranking.js';

const clean = (value) => String(value ?? '').trim();
const key = (value) => clean(value).toUpperCase();
const number = (value) => Number(value) || 0;
const emptyValues = () => [0, 0, 0, 0, 0];
const blank = (value) => clean(value) || '—';

function readRaw(rawData) {
  if (rawData && typeof rawData === 'object') return rawData;
  try { return JSON.parse(rawData || '{}') || {}; }
  catch { return {}; }
}

function getField(raw, ...fields) {
  const normalized = Object.fromEntries(
    Object.entries(raw).map(([name, value]) => [name.trim().toLowerCase().replace(/\s+/g, ' '), value]),
  );
  for (const field of fields) {
    const value = normalized[field];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return null;
}

function addTo(map, name, flags) {
  const lookup = key(name);
  if (!lookup) return;
  const old = map.get(lookup) || { name: clean(name), values: emptyValues() };
  old.values = old.values.map((value, index) => value + flags[index]);
  map.set(lookup, old);
}

function detailDate(value) {
  const iso = date(value);
  return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '—';
}

/**
 * Generate Backdate from the Header rows already stored by Upload Data SPK.
 * Matches the previous Header-based Excel calculation:
 *   total = all valid SPK codes
 *   <3 = delta != 0 AND -1 < delta < 3
 *   3-7 = 2 < delta < 8
 *   >7 = delta > 7
 *   backdate = Created On > Tanggal SPK
 *   percent = backdate / total
 * The "Sheet2" directory in the old manual workbook is replaced by PIC per
 * Bagian, which is the directory already used by the Summary dashboard.
 */
export function calculateBackdateFromRecords(headers = [], pics = null) {
  const byUser = new Map();
  const bySection = new Map();
  const users = new Map();
  const sections = new Map();
  const details = [];
  let missingDates = 0;
  let total = 0;

  for (const pic of pics ?? []) {
    if (number(pic.is_deleted)) continue;
    const code = key(pic.created_by);
    if (!code) continue;
    users.set(code, {
      labels: [blank(pic.display_name), code, blank(pic.section_name)],
      values: emptyValues(),
      ratio: null,
    });
    const sectionName = clean(pic.section_name);
    if (sectionName && !sections.has(key(sectionName))) {
      sections.set(key(sectionName), {
        labels: [sectionName, '—'],
        values: emptyValues(),
        ratio: null,
      });
    }
  }

  for (const header of headers) {
    const code = clean(header.spk_code);
    if (!code) continue;
    const raw = readRaw(header.raw_data);
    const user = key(header.created_by || getField(raw, 'created by', 'created_by'));
    const section = clean(getField(raw, 'penanggung jawab', 'bagian') || users.get(user)?.labels[2]);
    const adminName = clean(getField(raw, 'full name') || user);

    total += 1;
    // The total column counts all Header records, even if one of the dates
    // is missing. Invalid date pairs cannot be classified as Backdate.
    const spkSerial = serial(getField(raw, 'tanggal spk', 'tgl.spk', 'tgl spk', 'tgl_spk'));
    const createdSerial = serial(getField(raw, 'created on', 'created_on'));
    let flags = [1, 0, 0, 0, 0];

    if (spkSerial && createdSerial && Number.isFinite(spkSerial) && Number.isFinite(createdSerial)) {
      const delta = createdSerial - spkSerial;
      flags = [
        1,
        Number(delta !== 0 && delta > -1 && delta < 3),
        Number(delta > 2 && delta < 8),
        Number(delta > 7),
        Number(createdSerial > spkSerial),
      ];
      if (flags[4]) {
        details.push({
          code,
          user: user || '—',
          section: section || '—',
          date: detailDate(spkSerial),
          created: detailDate(createdSerial),
          days: delta,
        });
      }
    } else {
      missingDates += 1;
    }

    // Only the admin table is scoped to the directory. All headers still count by section.
    if (user && (pics === null || users.has(user))) {
      if (!users.has(user)) {
        users.set(user, {
          labels: [adminName || user, user, blank(section)],
          values: emptyValues(),
          ratio: null,
        });
      }
      const item = users.get(user);
      // Resolve the section from the actual Header if the PIC directory
      // has no corresponding entry.
      if (item.labels[2] === '—' && section) item.labels[2] = section;
      item.values = item.values.map((value, index) => value + flags[index]);
    }

    if (section) {
      const sectionKey = key(section);
      if (!sections.has(sectionKey)) {
        sections.set(sectionKey, {
          labels: [section, '—'],
          values: emptyValues(),
          ratio: null,
        });
      }
      const item = sections.get(sectionKey);
      item.values = item.values.map((value, index) => value + flags[index]);
    }
  }

  const finalize = (items) => [...items.values()].map((item) => ({
    ...item,
    ratio: item.values[0] ? item.values[4] / item.values[0] : null,
  }));
  return rankBackdateTables({
    admin: finalize(users),
    sections: finalize(sections),
    details,
    total,
    missingDates,
  });
}
