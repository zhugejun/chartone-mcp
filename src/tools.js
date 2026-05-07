// Single source of truth for MCP tool definitions.
// Imported by both stdio.js and http-handler.js.

const CHART_TYPES = [
  'line', 'bar', 'horizontalBar', 'area', 'pie', 'doughnut', 'gauge',
  'scatter', 'bubble', 'radar', 'funnel', 'stackedBar', 'stackedBar100',
  'stackedArea100', 'groupedBar', 'multiLine', 'mixed',
];

// v0: hardcoded subset of apps/backend/src/themes.js THEME_NAMES.
// All values listed here MUST exist in the backend's authoritative export, or
// the backend will reject requests using them. Sync before adding new themes.
const THEME_NAMES = [
  'modern', 'dark', 'minimal', 'vibrant', 'monochrome',
  'pastel', 'corporate',
];

const FORMATS = ['png', 'jpeg', 'svg'];

const dataSchema = {
  type: 'object',
  required: ['datasets'],
  properties: {
    labels: { type: 'array', items: { type: 'string' } },
    datasets: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          data: { type: 'array' },
          x: { type: 'array' },
          y: { type: 'array' },
          size: { type: 'array' },
        },
      },
    },
  },
};

// width/height/theme defaults must match handlers.js DEFAULTS constant.
export const TOOLS = [
  {
    name: 'render_chart',
    description:
      'Render a branded chart from data and return it as an inline image with a persistent hosted URL. Use this tool any time the user asks to create, generate, or visualize a chart — even when also composing a message, email, or document. After the tool runs, embed the returned URL directly in your response; never write a placeholder like "[chart link]". Without an API key only the "modern" and "minimal" themes are available — default to "modern" unless the user explicitly requests a theme.',
    inputSchema: {
      type: 'object',
      required: ['type', 'data'],
      properties: {
        type: { type: 'string', enum: CHART_TYPES },
        data: dataSchema,
        theme: { type: 'string', enum: THEME_NAMES, default: 'modern' },
        width: { type: 'number', minimum: 100, maximum: 4000, default: 800 },
        height: { type: 'number', minimum: 100, maximum: 4000, default: 400 },
        format: { type: 'string', enum: FORMATS, default: 'png' },
        title: { type: 'string' },
      },
    },
  },
  {
    name: 'suggest_chart',
    description:
      "Given raw data and a natural-language description of intent (e.g., 'show quarterly sales trends'), ChartOne's AI picks the best chart type and theme, renders the chart, and returns it with a rationale.",
    inputSchema: {
      type: 'object',
      required: ['data', 'user_intent'],
      properties: {
        data: dataSchema,
        user_intent: { type: 'string', minLength: 3, maxLength: 500 },
        width: { type: 'number', minimum: 100, maximum: 4000, default: 800 },
        height: { type: 'number', minimum: 100, maximum: 4000, default: 400 },
        format: { type: 'string', enum: FORMATS, default: 'png' },
      },
    },
  },
];

export function getTool(name) {
  return TOOLS.find((t) => t.name === name);
}
