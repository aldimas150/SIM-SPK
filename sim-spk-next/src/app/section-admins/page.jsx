import { redirect } from 'next/navigation';
import LegacyClient from '../../components/layout/LegacyClient.jsx';
import { currentServerSession } from '../../lib/server/auth/page-access.js';

export const dynamic = 'force-dynamic';

export default async function SectionAdminsPage() {
  const session = await currentServerSession();
  if (session.data.user?.role !== 'admin') redirect('/login');
  return <LegacyClient page="section_admins" />;
}
