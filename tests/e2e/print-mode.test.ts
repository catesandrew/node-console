import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';

const execFileAsync = promisify(execFile);

test('built cli supports print mode end-to-end', async () => {
  const entry = path.resolve(process.cwd(), 'dist/main.js');
  const { stdout } = await execFileAsync(process.execPath, [entry, '--print', '--prompt', 'hello from e2e']);

  assert.match(stdout, /hello from e2e/);
});
