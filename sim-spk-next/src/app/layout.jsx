import '../styles/global-loading.css';
import '../styles/lucide-icons.css';
import '../styles/smooth.css';
import '../styles/button-system.css';
import './globals.css';

export const metadata = {
  title: 'SIM-SPK | Monitoring Surat Perintah Kerja',
  description: 'Monitoring Surat Perintah Kerja SIM-SPK',
};

export default function RootLayout({ children }) {
  return <html lang="id"><body>{children}</body></html>;
}
