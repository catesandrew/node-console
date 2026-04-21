import test from 'node:test';
import assert from 'node:assert/strict';
import { QueryEngine } from '../src/QueryEngine.js';

test('QueryEngine emits an assistant message for a completed turn', async () => {
  const engine = new QueryEngine();
  const result = await engine.submitTurn({
    prompt: 'unit test prompt',
    mode: 'chat'
  });

  assert.ok(result.events.length > 0);
  assert.equal(result.messages.at(-1)?.role, 'assistant');
  assert.match(result.messages.at(-1)?.content ?? '', /unit test prompt/);
});
