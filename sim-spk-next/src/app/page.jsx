import { redirect } from 'next/navigation';

const pages = {
  summary: '/summary',
  detail: '/summary#openSpkDetail',
  login: '/login',
  import: '/import',
  section_admins: '/section-admins',
};

export default async function LegacyRoute({ searchParams }) {
  const query = await searchParams;
  const legacyPage = query?.page || 'summary';
  const target = pages[legacyPage] || '/summary';
  const extras = new URLSearchParams();
  for (const [key, value] of Object.entries(query || {})) {
    if (key === 'page' || value == null) continue;
    for (const item of Array.isArray(value) ? value : [value]) extras.append(key, item);
  }
  redirect(target + (extras.size ? '?' + extras.toString() : ''));
}
