import test from 'node:test';
import assert from 'node:assert/strict';
import { pageForUrl, loadingMessage } from '../src/components/layout/page-loading.js';

const resolvePage = path => pageForUrl(new URL(path, 'http://localhost'));

test('legacy and direct navigation use the same loading messages', () => {
  for (const name of ['portal', 'summary', 'login', 'import', 'section_admins', 'backdate']) {
    const page = resolvePage('/' + name.replace('_', '-') + '?month=11');
    assert.equal(page, name);
    assert.equal(resolvePage('/?page=' + name), page);
    assert.equal(loadingMessage.title, 'Memuat Laman');
  }
  assert.equal(loadingMessage.description, 'Mohon tunggu sebentar...');
  assert.equal(resolvePage('/?page=detail'), 'summary');
  assert.equal(resolvePage('/?page=export'), null);
  assert.equal(resolvePage('/api/backdate'), null);
});
