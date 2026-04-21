import test from 'node:test';
import assert from 'node:assert/strict';
import { runCli } from '../src/main.js';

test('runCli returns print-mode output without throwing', async () => {
  const chunks: string[] = [];

  const exitCode = await runCli(
    ['node', 'tui-shell', '--print', '--prompt', 'hello from unit test'],
    {
      stdout: {
        write(chunk: string) {
          chunks.push(chunk);
        }
      }
    }
  );

  assert.equal(exitCode, 0);
  assert.match(chunks.join(''), /hello from unit test/);
});
