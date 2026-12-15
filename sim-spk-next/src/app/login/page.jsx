import { redirect } from 'next/navigation';
import LegacyClient from '../../components/layout/LegacyClient.jsx';
import { currentServerSession } from '../../lib/server/auth/page-access.js';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const session = await currentServerSession();
  if (session.data.user?.role === 'admin') redirect('/import');
  return <LegacyClient page="login" />;
}
