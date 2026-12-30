'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { filterBackdateDetails } from '../../lib/calculations/backdate-ranking.js';
import { rankBackdateTables } from '../../lib/calculations/backdate-ranking.js';
import {
  Globe,
  Activity,
  CloudUpload,
  UsersRound,
  CalendarClock,
  Menu,
  UserRoundMinus,
  UserRoundCog,
  Layers,
  Search,
} from 'lucide-react';
import { minimumPageMs } from '../../components/layout/page-loading.js';
import { LoadingProvider, useLoading, beginPageTransition } from '../../components/layout/LoadingContext.jsx';
import { useReferenceScale } from '../../hooks/useReferenceScale.js';
import styles from './backdate.module.css';
import BackdateCharts from '../../components/charts/backdate-charts.jsx';

async function readJsonResponse(response, label) {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    if (response.status === 404) {
      throw new Error(`API ${label} tidak ditemukan (HTTP 404). Pastikan seluruh file patch telah ditimpa dan server Next.js dijalankan ulang.`);
    }
    throw new Error(`API ${label} mengembalikan respons HTML/non-JSON (HTTP ${response.status}). Periksa error di terminal Next.js.`);
  }
  const payload = await response.json();
  if (!response.ok || payload?.error) {
    throw new Error(payload?.error || `Gagal mengambil ${label} (HTTP ${response.status}).`);
  }
  return payload;
}

function ReportTable({ title, columns, rows, renderRow, sortedBy }) {
  return (
    <>
      <div className={styles.scroll} tabIndex={0} role="region" aria-label={title}>
        <table aria-label={title}>
          <thead><tr>{columns.map(column => (
            <th key={column} scope="col" aria-sort={column === sortedBy ? 'descending' : undefined}>
              {column.replace(/ (hari|Backdate)$/, '\n$1')}
              {column === sortedBy && <span aria-hidden="true"> ↓</span>}
            </th>
          ))}</tr></thead>
          <tbody>
            {rows.map(renderRow)}
            {!rows.length && <tr><td colSpan={columns.length}>Tidak ada data yang sesuai.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function Backdate() {
  return <LoadingProvider page="backdate"><BackdateContent /></LoadingProvider>;
}

function BackdateContent() {
  const { startLoading } = useLoading();
  const [expanded, setExpanded] = useState(false);
  const [admin, setAdmin] = useState(null);
  const [report, setData] = useState(null);
  const data = useMemo(() => rankBackdateTables(report), [report]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [q, setQ] = useState('');
  const [selection, setSelection] = useState(null);
  const detailRef = useRef(null);
  const showDetails = useCallback((field, value, label) => {
    setQ('');
    setSelection({ field, value, label });
  }, []);
  useEffect(() => {
    if (!selection) return;
    detailRef.current?.focus({ preventScroll: true });
    detailRef.current?.scrollIntoView({ block: 'start' });
  }, [selection]);
  const details = filterBackdateDetails(data?.details, selection, q);
  const [csrf, setCsrf] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  // The same body classes, sidebar persistence, and desktop reference scale
  // as Summary, Upload Data SPK and Admin per Bagian.
  useLayoutEffect(() => {
    const body = document.body;
    // Remove page-specific classes left by the legacy routes before enabling
    // the Backdate shell. This prevents transient Import/Summary styles.
    body.classList.remove('reference-import', 'reference-pics', 'summary-dashboard');
    body.classList.add('app-shell', 'reference-admin', 'reference-backdate');
    return () => {
      body.classList.remove('app-shell', 'reference-admin', 'reference-backdate', 'sidebar-expanded');
    };
  }, []);

  useLayoutEffect(() => {
    document.body.classList.toggle('sidebar-expanded', expanded);
  }, [expanded]);

  useReferenceScale();

  async function logout(event) {
    event.preventDefault();
    if (loggingOut || !csrf) return;
    setLoggingOut(true);
    const startedAt = Date.now();
    const stop = startLoading({ startedAt, minimumDurationMs: minimumPageMs });
    try {
      const body = new URLSearchParams({ _csrf: csrf });
      const response = await fetch('/api?page=logout', {
        method: 'POST', credentials: 'same-origin', body,
      });
      const payload = await response.json();
      if (!response.ok || payload.error) throw new Error(payload.error || 'Gagal keluar dari sistem.');
      beginPageTransition('/login', startLoading, { startedAt });
      stop();
    } catch (err) {
      setError(err.message || 'Gagal keluar dari sistem.');
      setLoggingOut(false);
      stop();
    }
  }

  useEffect(() => {
    const stop = startLoading();
    const controller = new AbortController();
    let active = true;

    try {
      setExpanded(localStorage.getItem('monitoring-spk-sidebar-expanded') === 'true');
    } catch {}

    async function load() {
      try {
        const session = await fetch('/api?page=session', {
          credentials: 'same-origin',
          signal: controller.signal,
          cache: 'no-store',
        });
        const userData = await readJsonResponse(session, 'Sesi');
        if (active) {
          setAdmin(userData.user?.role === 'admin');
          setCsrf(userData.csrf || '');
        }

        // Uses the same import period as Summary (latest uploaded period by
        // default, or the explicit import_id/period_year/period_month).
        const params = new URLSearchParams(location.search);
        const source = new URLSearchParams();
        for (const name of ['import_id', 'period_year', 'period_month']) {
          if (params.has(name)) source.set(name, params.get(name));
        }
        const response = await fetch(`/api/backdate${source.size ? `?${source}` : ''}`, {
          credentials: 'same-origin',
          signal: controller.signal,
          cache: 'no-store',
        });
        const payload = await readJsonResponse(response, 'SPK Backdate');
        if (active) setData(payload);
      } catch (err) {
        if (active && err.name !== 'AbortError') {
          setAdmin(false);
          setError(err.message || 'Tidak dapat terhubung ke server.');
        }
      } finally {
        if (active) { setBusy(false); stop(); }
      }
    }
    load();

    return () => {
      active = false;
      controller.abort();
      stop();
    };
  }, [startLoading]);

  const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
  const ratioBadge = (ratio) => {
    if (ratio == null) return '—';
    const value = ratio * 100;
    const color = value >= 20 ? styles.badgeHigh : value >= 10 ? styles.badgeMedium : styles.badgeLow;
    return (
      <span className={`${styles.percentBadge} ${color}`}>
        {value.toLocaleString('id-ID', { maximumFractionDigits: 2 })}%
      </span>
    );
  };

  function table(title, rows, labels, note = '') {
    return (
      <section className={`${styles.card} ${styles.tableCard} ${styles.recapCard}`}>
        <div className={styles.recapCardHeader}>
          <h3>{title}</h3>
          <span className={styles.recapCount}>
            {labels.length === 2 ? <Layers aria-hidden="true" size={18} /> : <UsersRound aria-hidden="true" size={18} />}
            {fmt(rows.length)} {labels.length === 2 ? 'bagian' : 'admin'}
          </span>
        </div>
        <ReportTable title={title} rows={rows} sortedBy="Jml Backdate"
          columns={[...labels, 'Total SPK', '< 3 hari', '3–7 hari', '> 7 hari', 'Jml Backdate', '% Backdate']}
          renderRow={(row, index) => (
            <tr key={index}>
              {row.labels.map((label, cell) => cell === 0
                ? <th key={cell} scope="row">
                    <button type="button" className={styles.recapLink} aria-controls="backdate-details"
                      onClick={() => labels.length === 2
                        ? showDetails('section', label, label)
                        : showDetails('user', row.labels[1], label)}>
                      {label}
                    </button>
                  </th>
                : <td key={cell}>{label}</td>)}
              {row.values.map((value, cell) => <td key={`v${cell}`}>{fmt(value)}</td>)}
              <td>{ratioBadge(row.ratio)}</td>
            </tr>
          )}
        />
        {note && <p className={styles.sourceText}>{note}</p>}
      </section>
    );
  }

  if (busy) return null;

  return (
    <div id="spk-backdate-root" className={`${styles.root} layout`}>
      <aside className="sidebar" aria-label="Navigasi utama">
        <button
          className="sidebar-toggle"
          type="button"
          aria-label="Buka atau tutup navigasi"
          aria-expanded={expanded}
          aria-controls="mainNavigation"
          title="Navigasi"
          onClick={() => {
            const next = !expanded;
            setExpanded(next);
            try { localStorage.setItem('monitoring-spk-sidebar-expanded', String(next)); } catch {}
          }}
        >
          <Menu size={22} aria-hidden="true" />
        </button>
        <nav className="side-nav" id="mainNavigation" aria-label="Menu utama">
          {[
            { label: 'Dashboard', href: '/summary', Icon: Activity },
            ...(admin ? [
              { label: 'Upload Data', href: '/import', Icon: CloudUpload },
              { label: 'Admin per Bagian', href: '/section-admins', Icon: UsersRound },
            ] : []),
            { label: 'SPK Backdate', href: '/backdate', Icon: CalendarClock },
          ].map(({ label, href, Icon }) => (
            <a
              key={href}
              className={`side-nav-link ${href === '/backdate' ? 'active' : ''}`}
              href={href}
              title={label}
              aria-label={label}
              aria-current={href === '/backdate' ? 'page' : undefined}
              data-tooltip-title={label}
            >
              <Icon size={21} aria-hidden="true" />
              <span className="side-nav-label">{label}</span>
            </a>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="app-header">
          <a className="app-brand" href="/summary" aria-label="Monitoring Surat Perintah Kerja - Dashboard">
            <img className="app-brand-logo" src="/assets/logo-ggf.png" alt="Logo Great Giant Foods" />
            <span className="app-brand-copy">
              <span className="app-brand-title">Monitoring Surat Perintah Kerja</span>
              <span className="app-brand-subtitle">Sistem Informasi Manajemen Estate PG 1</span>
            </span>
          </a>
          <nav className="app-actions" aria-label="Akses cepat">
            <a className="app-action" href="/portal" title="Portal">
              <Globe size={18} aria-hidden="true" /><span>Portal</span>
            </a>
            {admin === true ? (
              <form className="app-logout-form" onSubmit={logout}>
                <button className="app-action primary" type="submit" disabled={loggingOut || !csrf} title="Keluar">
                  <UserRoundMinus size={24} aria-hidden="true" /><span>Keluar</span>
                </button>
              </form>
            ) : admin === false ? (
              <a className="app-action primary" href="/login" title="Login Admin">
                <UserRoundCog size={24} aria-hidden="true" /><span>Login Admin</span>
              </a>
            ) : null}
          </nav>
        </header>
        <div className={styles.content}>

        {error && <section className={styles.card}><p role="alert" className={styles.error}>{error}</p></section>}
        {data?.empty && (
          <section className={styles.card}>
            <h2>Belum ada data SPK</h2>
            <p className={styles.sourceText}>Rekap Backdate akan muncul otomatis setelah data Header dan Analisa diunggah melalui menu Upload Data SPK.</p>
          </section>
        )}
        {data && !data.empty && (
          <>
            <BackdateCharts data={data} onSelect={showDetails} />

            {data.missingDates > 0 && (
              <section className={styles.card}>
                <p className={styles.sourceText}>
                  {fmt(data.missingDates)} SPK pada Header tidak memiliki pasangan tanggal yang valid,
                  sehingga tidak dihitung sebagai Backdate.
                </p>
              </section>
            )}

            <section className={styles.recapSection} aria-label="Rekap SPK">
              <div className={styles.recapGrid}>
              {table(
                'Rekap per Bagian',
                data.sections,
                ['Bagian', 'Sub Dept Head'],
              )}
              {table('Rekap per Admin', data.admin, ['Nama Admin', 'User', 'Bagian'])}
              </div>
            </section>

            <section id="backdate-details" ref={detailRef} tabIndex={-1} aria-label="Detail SPK Backdate"
              className={`${styles.card} ${styles.tableCard} ${styles.detailCard}`}>
              <div className={styles.detailHeader}>
                <h2>Detail SPK Backdate</h2>
                {selection && (
                  <div className={styles.detailFilter}>
                    <span role="status">{selection.field === 'user' ? 'Admin' : 'Bagian'} · {selection.label} · {fmt(details.length)} SPK</span>
                    <button type="button" className={styles.recapLink} onClick={() => {
                      setSelection(null);
                      setQ('');
                      detailRef.current?.focus({ preventScroll: true });
                    }}>Tampilkan semua</button>
                  </div>
                )}
                <label className={styles.detailSearch}>
                  <Search size={15} strokeWidth={1.8} aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Cari detail SPK Backdate"
                    placeholder="Cari SPK, user atau bagian"
                    value={q}
                    onChange={(event) => setQ(event.target.value)}
                  />
                </label>
              </div>
              <ReportTable key={JSON.stringify([selection, q])} title="Detail SPK Backdate" sortedBy="Selisih hari"
                columns={['Kode SPK', 'User', 'Bagian', 'Tanggal SPK', 'Created On', 'Selisih hari']}
                rows={details}
                renderRow={(record, index) => (
                  <tr key={`${record.code}-${index}`}>
                    {[record.code, record.user, record.section, record.date, record.created]
                      .map((value, cell) => <td key={cell}>{value}</td>)}
                    <td><span className={styles.dayBadge}>{record.days}</span></td>
                  </tr>
                )}
              />
            </section>
          </>
        )}
        </div>
      </main>
    </div>
  );
}
