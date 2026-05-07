import { test } from 'node:test';
import assert from 'node:assert';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const stdioPath = path.resolve(__dirname, '../stdio.js');

test('stdio bin lists both tools via MCP client', { timeout: 10_000 }, async () => {
  const transport = new StdioClientTransport({
    command: process.execPath, // current node
    args: [stdioPath],
    env: { ...process.env, CHARTONE_API_KEY: '' }, // anonymous
  });
  const client = new Client({ name: 'test-client', version: '0.0.0' }, { capabilities: {} });
  await client.connect(transport);
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepStrictEqual(names, ['render_chart', 'suggest_chart']);
  await client.close();
});
