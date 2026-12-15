import { handleApi } from '../../../../lib/server/api-handler.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const DELETE = async (request, { params }) => {
  const resolved = await params;
  const form = new FormData();
  form.set('import_id', resolved.id);
  form.set('_csrf', request.headers.get('x-csrf-token') || '');
  return handleApi(new Request(request.url, {
    method: 'POST',
    headers: { cookie: request.headers.get('cookie') || '' },
    body: form,
  }), 'delete_import');
};
