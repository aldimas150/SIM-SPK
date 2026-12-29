import '../../public/assets/css/typography.css';
import '../styles/global-loading.css';
import '../styles/lucide-icons.css';
import '../styles/smooth.css';
import '../styles/button-system.css';
import './globals.css';
// Single dashboard shell stylesheet used by both legacy and React views.
import '../../public/assets/css/app-shell.css';
import '../../public/assets/css/reference-desktop-scale.css';
import '../styles/unified-dashboard.css';
// Last visual layer; legacy views also append its public URL after legacy CSS.
import '../../public/assets/css/irrigation-reference.css';
// Typography, card rhythm and table controls unified across dashboard routes.
import '../../public/assets/css/dashboard-polish.css';
// Neutral gray typography becomes black across all pages.
import '../../public/assets/css/text-black.css';
// Shared shell dimensions and sidebar icon states; must be last.
import '../../public/assets/css/dashboard-header-nav.css';
// Final shared type scale keeps headings, controls and tables consistent on every route.
import '../../public/assets/css/typography-consistency.css';

export const metadata = {
  title: 'SIM-SPK | Monitoring Surat Perintah Kerja',
  description: 'Monitoring Surat Perintah Kerja SIM-SPK',
};

export default function RootLayout({ children }) {
  return <html lang="id"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></head><body>{children}</body></html>;
}
