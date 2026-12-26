import test from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest, normalizeISBN, getIsbnCoverUrl, resolveCoverUrl } from '../src/api/client.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' },
});
const withFetch = async (mock, run) => {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  try { await run(); } finally { globalThis.fetch = original; }
};
test('ISBN validation and exact edition cover URL', () => {
  assert.equal(normalizeISBN('978-0132350884'), '9780132350884');
  assert.equal(normalizeISBN('0-8044-2957-X'), '080442957X');
  assert.equal(normalizeISBN('9780132350885'), null);
  assert.equal(getIsbnCoverUrl('invalid'), null);
  assert.equal(getIsbnCoverUrl('9780132350884'), 'https://covers.openlibrary.org/b/isbn/9780132350884-M.jpg?default=false');
  assert.equal(resolveCoverUrl('javascript:alert(1)'), null);
  assert.equal(resolveCoverUrl('uploads/../secret.php'), null);
});
test('search params encoded and cookies included', async () => {
  await withFetch(async (url, opts) => {
    assert.equal(new URL(url).searchParams.get('q'), "C++ & SQL");
    assert.equal(opts.credentials, 'include');
    assert.equal(opts.headers['X-Biblio-Request'], undefined);
    return json({ success: true });
  }, () => apiRequest('ajax/books_search.php', { params: { q: 'C++ & SQL' } }));
});
test('writes include CSRF guard and JSON content type', async () => {
  await withFetch(async (_, opts) => {
    assert.equal(opts.headers['X-Biblio-Request'], '1');
    assert.equal(opts.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(opts.body), { livre_id: 1 });
    return json({ success: true });
  }, () => apiRequest('ajax/reserve_book.php', { method: 'POST', body: { livre_id: 1 } }));
});
test('multipart leaves boundary generation to the browser', async () => {
  const form = new FormData();
  form.append('titre', 'test');
  await withFetch(async (_, opts) => {
    assert.equal(opts.headers['Content-Type'], undefined);
    assert.equal(opts.body, form);
    return json({ success: true });
  }, () => apiRequest('admin/livres.php', { method: 'POST', body: form }));
});
test('temporary GET error retries once', async () => {
  let calls = 0;
  await withFetch(async () => ++calls === 1 ? json({success:false}, 503) : json({success:true}), async () => {
    assert.equal((await apiRequest('health.php')).success, true);
    assert.equal(calls, 2);
  });
});
test('mutation never retries after uncertain network failure', async () => {
  let calls = 0;
  await withFetch(async () => { calls++; throw new TypeError('network'); }, async () => {
    await assert.rejects(apiRequest('auth/logout.php', { method: 'POST' }), /Vérifiez si votre action/);
    assert.equal(calls, 1);
  });
});
test('HTML and invalid JSON are rejected even with HTTP 200', async () => {
  await withFetch(async () => new Response('<html>not an API</html>'), async () => {
    await assert.rejects(apiRequest('health.php'), /inattendue/);
  });
  await withFetch(async () => new Response('{', {headers:{'content-type':'application/json'}}), async () => {
    await assert.rejects(apiRequest('health.php'), /illisible/);
  });
});
test('403 errors preserve HTTP status and useful message', async () => {
  await withFetch(async () => json({success:false,message:'Accès refusé'},403), async () => {
    await assert.rejects(apiRequest('admin/dashboard.php'), e => e.status === 403 && e.message === 'Accès refusé');
  });
});
test('cancelled reads do not dispatch or retry', async () => {
  const controller = new AbortController();
  controller.abort();
  await withFetch(async () => assert.fail('Unexpected request'), async () => {
    await assert.rejects(apiRequest('health.php',{signal:controller.signal}), {name:'AbortError'});
  });
});
