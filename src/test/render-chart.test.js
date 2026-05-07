import { test } from 'node:test';
import assert from 'node:assert';
import { handleRenderChart } from '../handlers.js';

test('handleRenderChart returns image and text content blocks', async () => {
  const fakeClient = {
    renderChart: async (input) => ({
      imageBytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]), // PNG signature
      url: 'https://chartone.dev/render/abc',
      expiresAt: '2026-12-01T00:00:00Z',
      watermarked: false,
    }),
  };
  const result = await handleRenderChart(fakeClient, {
    type: 'bar',
    data: { datasets: [{ data: [1, 2, 3] }] },
  });

  assert.strictEqual(result.content.length, 2);
  assert.strictEqual(result.content[0].type, 'image');
  assert.strictEqual(result.content[0].mimeType, 'image/png');
  assert.ok(result.content[0].data); // base64 string

  assert.strictEqual(result.content[1].type, 'text');
  const meta = JSON.parse(result.content[1].text);
  assert.strictEqual(meta.url, 'https://chartone.dev/render/abc');
  assert.strictEqual(meta.expires_at, '2026-12-01T00:00:00Z');
});

test('handleRenderChart returns isError on client failure', async () => {
  const failingClient = { renderChart: async () => { throw new Error('429: rate limited'); } };
  const result = await handleRenderChart(failingClient, { type: 'bar', data: { datasets: [{ data: [1] }] } });
  assert.strictEqual(result.isError, true);
  assert.match(result.content[0].text, /rate limited|429/i);
});

test('handleRenderChart maps format to mimeType', async () => {
  const fakeClient = {
    renderChart: async () => ({
      imageBytes: new Uint8Array([1, 2, 3]),
      url: 'https://chartone.dev/render/svg1',
      expiresAt: '2026-12-01T00:00:00Z',
      watermarked: false,
    }),
  };
  const result = await handleRenderChart(fakeClient, {
    type: 'bar',
    data: { datasets: [{ data: [1] }] },
    format: 'svg',
  });
  assert.strictEqual(result.content[0].mimeType, 'image/svg+xml');
});
