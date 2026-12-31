import { Activity, Boxes, ClipboardList, Warehouse, ArrowRight, Globe, ShieldCheck, TriangleAlert } from 'lucide-react';
import { LoadingProvider } from '../../components/layout/LoadingContext.jsx';
import styles from './portal.module.css';

export const metadata = { title: 'Portal Dashboard Estate PG 1', description: 'Sistem Informasi Manajemen Estate PG 1' };
const menus = [
  { title: 'Monitoring SPK', subtitle: 'Sistem Monitoring Surat Perintah Kerja', description: 'Pemantauan SPK Open, SPK Close, lead time, dan ketepatan waktu penyelesaian.', icon: Activity, href: '/summary' },
  { title: 'Management Aset', subtitle: 'Sistem Management Aset', description: 'Menu management aset masih dalam tahap pembuatan.', icon: Boxes },
  { title: 'Monitoring Orderan', subtitle: 'Sistem Monitoring Orderan', description: 'Menu monitoring orderan masih dalam tahap pembuatan.', icon: ClipboardList },
  { title: 'Monitoring Gudang Virtual', subtitle: 'Sistem Monitoring Gudang Virtual', description: 'Menu monitoring gudang virtual masih dalam tahap pembuatan.', icon: Warehouse },
];

export default function PortalPage() {
  return (
    <LoadingProvider page="portal">
      <div className={styles.portal} id="portal">
        <header className={styles.header}>
          <div className={styles.row}>
            <div className={styles.brand}>
              <img src="/assets/logo-ggf.png" alt="Great Giant Foods" width="54" height="30" />
              <div>
                <h1>Portal Dashboard Estate PG 1</h1>
                <p>Sistem Informasi Manajemen Estate PG 1</p>
              </div>
            </div>
            <nav aria-label="Navigasi utama">
              <a href="https://estatepg1.online/"><Globe size={16} aria-hidden="true" /> Portal Utama Estate</a>
              <a href="/login" className={styles.admin}><ShieldCheck size={16} aria-hidden="true" /> Admin Pusat</a>
            </nav>
          </div>
        </header>
        <main className={styles.main}>
          <section className={styles.hero}>
            <img src="/assets/logo-ggf.png" alt="" width="70" height="38" />
            <h2>Portal Dashboard Estate PG 1</h2>
            <p>Portal terpusat untuk memantau dan mengelola operasional<br className={styles.desktopBreak} /> di Plantation Group 1 · Great Giant Pineapple.</p>
          </section>
          <section aria-labelledby="menu-heading">
            <div className={styles.heading}>
              <div>
                <h2 id="menu-heading">Pilih Menu Dashboard</h2>
                <p>Pilih salah satu menu untuk membuka sistem informasi yang tersedia.</p>
              </div>
              <span>{menus.length} Menu Dashboard</span>
            </div>
            <div className={styles.grid}>
              {menus.map(({ title, subtitle, description, icon: Icon, href }) => (
                <article className={styles.card} key={title} id={title.replaceAll(' ', '-')}>
                  <div className={styles.cardTop}>
                    <div className={styles.icon}><Icon size={22} aria-hidden="true" /></div>
                    <span>
                      {!href && <TriangleAlert size={13} aria-hidden="true" />}
                      {href ? 'Aktif' : 'Dalam Pembuatan'}
                    </span>
                  </div>
                  <h3>{title}</h3>
                  <p className={styles.subtitle}>{subtitle}</p>
                  <p className={styles.description}>{description}</p>
                  {href ? (
                    <a className={styles.action} href={href}>
                      Buka Menu {title} <ArrowRight size={16} aria-hidden="true" />
                    </a>
                  ) : (
                    <button className={styles.action} disabled>Dalam Pembuatan</button>
                  )}
                </article>
              ))}
            </div>
          </section>
        </main>
        <footer className={styles.footer}>
          <div className={styles.row}>
            <p>© {new Date().getFullYear()} Great Giant Foods. Portal Dashboard Estate PG 1.</p>
          </div>
        </footer>
      </div>
    </LoadingProvider>
  );
}
