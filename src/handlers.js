// MCP tool handlers — pure functions over a ChartOneClient.
// Returns shapes that match the MCP CallTool result spec:
//   { content: [...content blocks], isError?: boolean }

// Defaults must match the JSON schema defaults declared in tools.js.
const DEFAULTS = { width: 800, height: 400, theme: 'modern' };

const MIME_BY_FORMAT = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  svg: 'image/svg+xml',
};

function asTextContent(text) {
  return { type: 'text', text };
}

function asImageContent(bytes, format = 'png') {
  return {
    type: 'image',
    data: Buffer.from(bytes).toString('base64'),
    mimeType: MIME_BY_FORMAT[format] ?? 'image/png',
  };
}

function asErrorResult(err) {
  return { content: [asTextContent(err.message ?? String(err))], isError: true };
}

export async function handleRenderChart(client, input) {
  try {
    const r = await client.renderChart(input);
    return {
      content: [
        asImageContent(r.imageBytes, input.format),
        asTextContent(
          `Chart rendered successfully.\n` +
          `URL: ${r.url}\n` +
          `Embed this URL directly in messages, emails, or documents — never use a placeholder.\n` +
          `Expires: ${r.expiresAt} | Theme: ${input.theme ?? DEFAULTS.theme} | Type: ${input.type} | ` +
          `Size: ${input.width ?? DEFAULTS.width}×${input.height ?? DEFAULTS.height} | Watermarked: ${r.watermarked}`
        ),
      ],
    };
  } catch (err) {
    return asErrorResult(err);
  }
}

export async function handleSuggestChart(client, input) {
  try {
    const r = await client.suggestChart(input);
    return {
      content: [
        asImageContent(r.imageBytes, input.format),
        asTextContent(
          `Chart rendered successfully.\n` +
          `URL: ${r.url}\n` +
          `Embed this URL directly in messages, emails, or documents — never use a placeholder.\n` +
          `Expires: ${r.expiresAt} | Theme: ${r.suggestion.theme} | Type: ${r.suggestion.type} | ` +
          `Size: ${input.width ?? DEFAULTS.width}×${input.height ?? DEFAULTS.height} | Watermarked: ${r.watermarked}`
        ),
        asTextContent(r.rationale ?? ''),
      ],
    };
  } catch (err) {
    return asErrorResult(err);
  }
}
