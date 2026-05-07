import { test, mock } from 'node:test';
import assert from 'node:assert';
import { ChartOneClient } from '../client.js';

function makeFetch(responses) {
  // responses: array of { status, body, headers }, returned in order
  let i = 0;
  return mock.fn(async () => {
    const r = responses[i++];
    return {
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      headers: { get: (k) => r.headers?.[k.toLowerCase()] },
      arrayBuffer: async () =>
        r.body instanceof ArrayBuffer ? r.body : new TextEncoder().encode(JSON.stringify(r.body)).buffer,
      json: async () => r.body,
    };
  });
}

test('client.renderChart sends correct request shape', async () => {
  const fetchFn = makeFetch([
    { status: 200, body: new ArrayBuffer(1024), headers: { 'content-type': 'image/png', 'x-watermark': 'true' } },
    { status: 200, body: { shortUrl: '/render/abc123', fullUrl: 'https://chartone.dev/render/abc123', expiresAt: '2026-12-01T00:00:00Z' } },
  ]);
  const client = new ChartOneClient({ apiUrl: 'https://api.example.com', apiKey: 'sk-test', fetch: fetchFn });
  const result = await client.renderChart({ type: 'bar', data: { datasets: [{ data: [1, 2, 3] }] } });

  assert.strictEqual(fetchFn.mock.callCount(), 2);
  const renderCall = fetchFn.mock.calls[0].arguments;
  assert.strictEqual(renderCall[0], 'https://api.example.com/v1/chart');
  assert.strictEqual(renderCall[1].method, 'POST');
  assert.strictEqual(renderCall[1].headers.Authorization, 'Bearer sk-test');

  assert.ok(result.imageBytes instanceof Uint8Array);
  assert.strictEqual(result.url, 'https://chartone.dev/render/abc123');
  assert.strictEqual(result.watermarked, true);
});

test('client omits Authorization header when no key', async () => {
  const fetchFn = makeFetch([
    { status: 200, body: new ArrayBuffer(1024), headers: { 'content-type': 'image/png', 'x-watermark': 'true' } },
    { status: 200, body: { shortUrl: '/render/xyz', fullUrl: 'https://chartone.dev/render/xyz', expiresAt: '2026-05-13T00:00:00Z' } },
  ]);
  const client = new ChartOneClient({ apiUrl: 'https://api.example.com', fetch: fetchFn });
  await client.renderChart({ type: 'bar', data: { datasets: [{ data: [1] }] } });
  const renderCall = fetchFn.mock.calls[0].arguments[1];
  assert.strictEqual(renderCall.headers.Authorization, undefined);
});

test('client.renderChart throws on render error', async () => {
  const fetchFn = makeFetch([{ status: 429, body: { error: 'Rate limited' }, headers: {} }]);
  const client = new ChartOneClient({ apiUrl: 'https://api.example.com', fetch: fetchFn });
  await assert.rejects(
    client.renderChart({ type: 'bar', data: { datasets: [{ data: [1] }] } }),
    /Rate limited|429/,
  );
});

test('client.suggestChart sends generateChart=true and returns rationale', async () => {
  const fetchFn = makeFetch([
    {
      status: 200,
      body: {
        suggestion: { type: 'bar', theme: 'modern', rationale: 'Categorical comparison.' },
        chart: { imageBase64: Buffer.from('fake').toString('base64'), format: 'png' },
      },
      headers: {},
    },
    { status: 200, body: { shortUrl: '/render/sug1', fullUrl: 'https://chartone.dev/render/sug1', expiresAt: '2026-12-01T00:00:00Z' } },
  ]);
  const client = new ChartOneClient({ apiUrl: 'https://api.example.com', apiKey: 'sk-test', fetch: fetchFn });
  const result = await client.suggestChart({ data: { datasets: [{ data: [1] }] }, user_intent: 'compare quarters' });

  assert.strictEqual(fetchFn.mock.calls[0].arguments[0], 'https://api.example.com/v1/ai/suggest-chart');
  const sentBody = JSON.parse(fetchFn.mock.calls[0].arguments[1].body);
  assert.strictEqual(sentBody.generateChart, true);

  assert.ok(result.imageBytes instanceof Uint8Array);
  assert.strictEqual(result.rationale, 'Categorical comparison.');
  assert.strictEqual(result.suggestion.type, 'bar');
});
