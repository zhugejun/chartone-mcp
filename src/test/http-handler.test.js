import { test } from 'node:test';
import assert from 'node:assert';
import { handleHttpRequest } from '../http-handler.js';

const stubClient = {
  renderChart: async () => ({
    imageBytes: new Uint8Array([0x89]),
    url: 'https://chartone.dev/render/h1',
    expiresAt: '2026-12-01T00:00:00Z',
    watermarked: true,
  }),
  suggestChart: async () => ({
    imageBytes: new Uint8Array([0x89]),
    url: 'https://chartone.dev/render/h2',
    expiresAt: '2026-12-01T00:00:00Z',
    suggestion: { type: 'bar', theme: 'modern' },
    rationale: 'Test rationale.',
    watermarked: true,
  }),
};

test('handleHttpRequest returns tool list on tools/list', async () => {
  const res = await handleHttpRequest(stubClient, { method: 'tools/list' });
  assert.strictEqual(res.tools.length, 2);
});

test('handleHttpRequest dispatches tools/call to render_chart', async () => {
  const res = await handleHttpRequest(stubClient, {
    method: 'tools/call',
    params: { name: 'render_chart', arguments: { type: 'bar', data: { datasets: [{ data: [1] }] } } },
  });
  assert.strictEqual(res.content.length, 2);
  assert.strictEqual(res.content[0].type, 'image');
});

test('handleHttpRequest returns JSON-RPC error for unknown method', async () => {
  const res = await handleHttpRequest(stubClient, { method: 'unknown' });
  assert.strictEqual(res.error.code, -32601);
  assert.match(res.error.message, /unknown/i);
});
