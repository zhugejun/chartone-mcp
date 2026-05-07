import { test } from 'node:test';
import assert from 'node:assert';
import { handleSuggestChart } from '../handlers.js';

test('handleSuggestChart returns image, url, and rationale blocks', async () => {
  const fakeClient = {
    suggestChart: async (input) => ({
      imageBytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
      url: 'https://chartone.dev/render/sug1',
      expiresAt: '2026-12-01T00:00:00Z',
      suggestion: { type: 'stackedBar', theme: 'modern' },
      rationale: 'Stacked bar best shows part-to-whole over categories.',
      watermarked: false,
    }),
  };
  const result = await handleSuggestChart(fakeClient, {
    data: { datasets: [{ data: [1, 2] }] },
    user_intent: 'show category breakdown',
  });

  assert.strictEqual(result.content.length, 3);
  assert.strictEqual(result.content[0].type, 'image');
  assert.strictEqual(result.content[1].type, 'text');
  assert.strictEqual(result.content[2].type, 'text');

  const meta = JSON.parse(result.content[1].text);
  assert.strictEqual(meta.type, 'stackedBar');
  assert.strictEqual(meta.theme, 'modern');

  assert.match(result.content[2].text, /stacked bar/i);
});

test('handleSuggestChart returns isError on client failure', async () => {
  const failingClient = { suggestChart: async () => { throw new Error('AI quota exceeded'); } };
  const result = await handleSuggestChart(failingClient, {
    data: { datasets: [{ data: [1] }] },
    user_intent: 'anything',
  });
  assert.strictEqual(result.isError, true);
  assert.match(result.content[0].text, /quota/i);
});
