import React from 'react';
import { App } from './components/App.js';
import { REPL } from './screens/REPL.js';
import type { Root } from './ink.js';
import type { CliOptions } from './entrypoints/cli.js';
import type { InitArtifacts } from './types.js';

export interface LaunchReplArgs {
  root: Root;
  options: CliOptions;
  init: InitArtifacts;
}

export async function launchRepl({ root, options, init }: LaunchReplArgs): Promise<void> {
  root.render(
    <App initialCwd={init.cwd} startupNotes={init.startupNotes} theme={options.theme}>
      <REPL initialPrompt={options.prompt} />
    </App>
  );
}
