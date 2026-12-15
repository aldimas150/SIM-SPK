import { handleApi } from '../../../lib/server/api-handler.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const POST = (request) => handleApi(request, 'logout');
