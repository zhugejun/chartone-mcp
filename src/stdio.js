#!/usr/bin/env node
if (process.argv.includes('--version') || process.argv.includes('-v')) {
  const { createRequire } = await import('module');
  const require = createRequire(import.meta.url);
  console.log(require('../package.json').version);
  process.exit(0);
}

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { TOOLS } from './tools.js';
import { ChartOneClient } from './client.js';
import { handleRenderChart, handleSuggestChart } from './handlers.js';

const apiUrl = process.env.CHARTONE_API_URL || 'https://api.chartone.dev';
const apiKey = process.env.CHARTONE_API_KEY; // anonymous if absent

const client = new ChartOneClient({ apiUrl, apiKey });

const server = new Server(
  { name: 'chartone-mcp', version: '0.1.5' },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  switch (name) {
    case 'render_chart':  return handleRenderChart(client, args ?? {});
    case 'suggest_chart': return handleSuggestChart(client, args ?? {});
    default:              return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
