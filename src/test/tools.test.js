import { test } from 'node:test';
import assert from 'node:assert';
import { TOOLS, getTool } from '../tools.js';

test('TOOLS exports an array with render_chart and suggest_chart', () => {
  const names = TOOLS.map((t) => t.name);
  assert.deepStrictEqual(names.sort(), ['render_chart', 'suggest_chart']);
});

test('render_chart input schema requires type and data', () => {
  const tool = getTool('render_chart');
  assert.ok(tool.inputSchema.required.includes('type'));
  assert.ok(tool.inputSchema.required.includes('data'));
});

test('render_chart input schema lists chart types including bar and mixed', () => {
  const tool = getTool('render_chart');
  const types = tool.inputSchema.properties.type.enum;
  assert.ok(types.length > 0);
  assert.ok(types.includes('bar'));
  assert.ok(types.includes('mixed'));
});

test('suggest_chart requires data and user_intent', () => {
  const tool = getTool('suggest_chart');
  assert.ok(tool.inputSchema.required.includes('data'));
  assert.ok(tool.inputSchema.required.includes('user_intent'));
});

test('getTool returns undefined for unknown tool name', () => {
  assert.strictEqual(getTool('nonexistent'), undefined);
});
