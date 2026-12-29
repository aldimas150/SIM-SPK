export const minimumPageMs = 450;

const pages = {
  portal: 'Portal Dashboard',
  summary: 'Summary Monitoring SPK',
  import: 'Upload Data SPK',
  section_admins: 'Admin per Bagian',
  backdate: 'SPK Backdate',
  login: 'Login',
};

export function pageForUrl(url) {
  const name = url.pathname === '/'
    ? url.searchParams.get('page') || 'portal'
    : url.pathname.slice(1).replace(/\/$/, '').replace('section-admins', 'section_admins');
  if (name === 'detail') return 'summary';
  return Object.hasOwn(pages, name) ? name : null;
}

// The same text is rendered before hydration, during requests and across redirects.
export const loadingMessage = Object.freeze({
  title: 'Memuat Laman',
  description: 'Mohon tunggu sebentar...',
});
