import { headers } from 'next/headers';
import { getSession } from './session.js';

export async function currentServerSession() {
  const requestHeaders = await headers();
  return getSession(new Request('http://localhost', { headers: requestHeaders }));
}
