import crypto from 'node:crypto';
import { createCsv, exportFilename } from './services/csv.js';
import { verifyAdministrator } from './services/auth.js';
import { deleteImport, importFiles, listImports } from './services/imports.js';
import { listPics, savePic } from './services/pics.js';
import { summary } from './services/summary.js';
import { backdate } from './services/backdate.js';
import { getSession, issueCsrf, matchesCsrf, persistSession, rotateSession } from './auth/session.js';

const MUTATING_PAGES = new Set(['login', 'logout', 'import', 'delete_import', 'section_admins']);
const PUBLIC_PAGES = new Set(['summary', 'detail', 'export', 'backdate']);

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function respond(session, response) {
  const cookie = await persistSession(session);
  const headers = new Headers(response.headers);
  headers.set('Set-Cookie', cookie);
  headers.set('Cache-Control', 'no-store');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function readBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
    const form = await request.formData();
    const body = {};
    for (const [key, value] of form.entries()) body[key] = value;
    return { body, form };
  }
  if (contentType.includes('application/json')) return { body: await request.json(), form: null };
  return { body: {}, form: null };
}

async function toExcelFile(value) {
  if (!value || typeof value.arrayBuffer !== 'function') return undefined;
  return { originalname: value.name, size: value.size, buffer: Buffer.from(await value.arrayBuffer()) };
}

function errorStatus(error) {
  return error?.code ? 500 : 422;
}

export async function handleApi(request, pageOverride = null) {
  const session = await getSession(request);
  const url = new URL(request.url);
  const page = pageOverride || url.searchParams.get('page') || 'summary';
  const method = request.method.toUpperCase();
  const post = method === 'POST';

  if (!['GET', 'POST'].includes(method)) {
    return respond(session, json({ error: 'Metode tidak valid' }, 405));
  }
  if (post && !MUTATING_PAGES.has(page)) {
    return respond(session, json({ error: 'Metode tidak valid' }, 405));
  }

  let body = {};
  let form = null;
  if (post) {
    try {
      ({ body, form } = await readBody(request));
    } catch {
      return respond(session, json({ error: 'Format permintaan tidak valid' }, 400));
    }
    if (page !== 'login' && page !== 'logout' && session.data.user?.role !== 'admin') {
      return respond(session, json({ error: 'Login Administrator diperlukan' }, 401));
    }
    issueCsrf(session);
    if (!matchesCsrf(session, body._csrf)) {
      return respond(session, json({ error: 'Sesi formulir tidak valid' }, 419));
    }
  } else {
    issueCsrf(session);
  }

  const user = session.data.user || null;
  const ok = (message) => json({ ...(message ? { message } : {}), user: session.data.user || null, csrf: session.data.csrf });

  if (page === 'session' && !post) return respond(session, ok());

  try {
    if (page === 'login' && post) {
      const administrator = await verifyAdministrator(body.email, body.password);
      if (!administrator) return respond(session, json({ error: 'Email atau password tidak sesuai' }, 401));
      rotateSession(session);
      session.data.user = administrator;
      session.data.csrf = cryptoToken();
      if (body.remember) {
        session.persistent = true;
        session.data.cookie = { ...session.data.cookie, originalMaxAge: 30 * 86400000, expires: new Date(Date.now() + 30 * 86400000).toISOString() };
      }
      return respond(session, ok('Login berhasil'));
    }

    if (page === 'logout' && post) {
      rotateSession(session);
      session.data.csrf = cryptoToken();
      return respond(session, ok('Anda berhasil keluar'));
    }

    if (!user && !(process.env.PUBLIC_SUMMARY !== 'false' && PUBLIC_PAGES.has(page))) {
      return respond(session, json({ error: 'Login Administrator diperlukan' }, 401));
    }

    if ((page === 'summary' || page === 'detail') && !post) {
      const period = url.searchParams.has('period_year') || url.searchParams.has('period_month')
        ? { year: url.searchParams.get('period_year'), month: url.searchParams.get('period_month') }
        : null;
      return respond(session, json(await summary(url.searchParams.get('import_id'), period)));
    }

    if (page === 'backdate' && !post) {
      const period = url.searchParams.has('period_year') || url.searchParams.has('period_month')
        ? { year: url.searchParams.get('period_year'), month: url.searchParams.get('period_month') }
        : null;
      return respond(session, json(await backdate(url.searchParams.get('import_id'), period)));
    }

    if (page === 'import') {
      if (post) {
        const headerValue = form?.get('header_file');
        const analysisValue = form?.get('analisa_file');
        const headerFile = await toExcelFile(headerValue);
        const analysisFile = await toExcelFile(analysisValue);
        if ((headerFile?.size || 0) > 50 * 1048576 || (analysisFile?.size || 0) > 50 * 1048576) {
          return respond(session, json({ error: 'Ukuran file melebihi batas 50 MB' }, 422));
        }
        return respond(session, ok(await importFiles(headerFile, analysisFile, user.id)));
      }
      return respond(session, json(await listImports(url.searchParams.get('p'))));
    }

    if (page === 'delete_import' && post) {
      if (!await deleteImport(body.import_id)) return respond(session, json({ error: 'Import tidak ditemukan' }, 422));
      return respond(session, ok('Data import dihapus'));
    }

    if (page === 'section_admins') {
      if (!post) return respond(session, json(await listPics()));
      const message = await savePic(body);
      return respond(session, ok(message));
    }

    if (page === 'export' && !post) {
      const rawId = url.searchParams.get('import_id');
      const selectedId = rawId == null || rawId === '' ? null : Number(rawId);
      if (selectedId !== null && (!Number.isInteger(selectedId) || selectedId < 1)) {
        return respond(session, json({ error: 'Periode export tidak valid' }, 400));
      }
      try {
        const data = await summary(selectedId);
        if (data.empty) return respond(session, json({ error: 'Belum ada data Summary untuk diexport.' }, 404));
        const csv = createCsv(data);
        const filename = exportFilename(data.currentImport.report_year, data.currentImport.report_month);
        const response = new Response(csv, {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="' + filename + '"',
          },
        });
        return respond(session, response);
      } catch (error) {
        console.error('Summary CSV export failed:', error);
        if (error.message === 'Periode tidak ditemukan') {
          return respond(session, json({ error: 'Periode export tidak ditemukan' }, 404));
        }
        return respond(session, json({ error: 'Gagal menyiapkan Summary CSV karena kesalahan server atau database.' }, 500));
      }
    }

    return respond(session, json({ error: 'Halaman tidak ditemukan' }, 404));
  } catch (error) {
    console.error('SIM-SPK API request failed:', error);
    const message = error?.code ? 'Server gagal memproses permintaan. Periksa log backend.' : error.message;
    return respond(session, json({ error: message || 'Permintaan gagal' }, errorStatus(error)));
  }
}

function cryptoToken() {
  return crypto.randomBytes(32).toString('hex');
}
