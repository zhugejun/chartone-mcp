// Thin HTTP wrapper around the ChartOne API.
// Composes /v1/chart (or /v1/ai/suggest-chart) + /v1/short-url so callers
// always get back image bytes + persistent URL.

const DEFAULT_API_URL = 'https://api.chartone.dev';

export class ChartOneClient {
  constructor({ apiUrl = DEFAULT_API_URL, apiKey, fetch: fetchFn = globalThis.fetch } = {}) {
    this.apiUrl = apiUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
    this.fetch = fetchFn;
  }

  _headers(extra = {}) {
    const h = { 'Content-Type': 'application/json', ...extra };
    if (this.apiKey) h.Authorization = `Bearer ${this.apiKey}`;
    return h;
  }

  async _post(path, body, { binary = false } = {}) {
    const res = await this.fetch(`${this.apiUrl}${path}`, {
      method: 'POST',
      headers: this._headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let detail = '';
      try { detail = JSON.stringify(await res.json()); } catch {}
      throw new Error(`ChartOne ${path} failed: ${res.status} ${detail}`);
    }
    return binary
      ? { bytes: new Uint8Array(await res.arrayBuffer()), headers: res.headers }
      : { json: await res.json(), headers: res.headers };
  }

  async _persist({ type, data, theme, width, height, format }) {
    const { json } = await this._post('/v1/short-url', {
      chartConfig: { type, data },
      theme,
      width,
      height,
      format,
    });
    return { url: json.fullUrl, expiresAt: json.expiresAt };
  }

  async renderChart(input) {
    const { bytes, headers } = await this._post('/v1/chart', input, { binary: true });
    const watermarked = headers.get('x-watermark') === 'true';
    const persisted = await this._persist({
      type: input.type,
      data: input.data,
      theme: input.theme,
      width: input.width,
      height: input.height,
      format: input.format,
    });
    return { imageBytes: bytes, url: persisted.url, expiresAt: persisted.expiresAt, watermarked };
  }

  async suggestChart(input) {
    const { json } = await this._post('/v1/ai/suggest-chart', { ...input, generateChart: true });
    const imageBytes = new Uint8Array(Buffer.from(json.chart.imageBase64, 'base64'));
    const persisted = await this._persist({
      type: json.suggestion.type,
      data: input.data,
      theme: json.suggestion.theme,
      width: input.width,
      height: input.height,
      format: input.format ?? 'png',
    });
    return {
      imageBytes,
      url: persisted.url,
      expiresAt: persisted.expiresAt,
      suggestion: json.suggestion,
      rationale: json.suggestion.rationale,
      watermarked: false,
    };
  }
}
