import { handleApi } from '../../../lib/server/api-handler.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const GET = (request) => handleApi(request, 'section_admins');
export const POST = (request) => handleApi(request, 'section_admins');
