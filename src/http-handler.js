import { TOOLS } from './tools.js';
import { handleRenderChart, handleSuggestChart } from './handlers.js';

export async function handleHttpRequest(client, request) {
  if (request.method === 'tools/list') {
    return { tools: TOOLS };
  }
  if (request.method === 'tools/call') {
    const { name, arguments: args } = request.params ?? {};
    switch (name) {
      case 'render_chart':  return handleRenderChart(client, args ?? {});
      case 'suggest_chart': return handleSuggestChart(client, args ?? {});
      default:              return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  }
  return { error: { code: -32601, message: `Method not found: ${request.method}` } };
}
