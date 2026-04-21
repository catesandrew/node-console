import { setTimeout as delay } from 'node:timers/promises';
import { runToolsWithPolicy } from './services/tools/toolOrchestration.js';
import { StreamingToolExecutor } from './services/tools/StreamingToolExecutor.js';
import type { QueryContext, QueryEvent } from './types.js';

function buildExampleReply(context: QueryContext): string {
  const modeLead =
    context.mode === 'bash'
      ? 'Example bash-mode response.'
      : context.mode === 'command'
        ? 'Example command-mode response.'
        : 'Example chat-mode response.';

  return [
    modeLead,
    `You asked: "${context.prompt}".`,
    'Replace this response builder with product-specific logic while preserving the query()/QueryEngine split.'
  ].join(' ');
}

export async function* query(context: QueryContext): AsyncGenerator<QueryEvent> {
  yield { type: 'status', value: 'Preparing turn context' };
  await delay(10);

  const previewTools = context.tools.slice(0, 2);
  const toolSummary = await runToolsWithPolicy(previewTools, context.prompt);
  for (const result of toolSummary) {
    yield { type: 'tool-result', toolId: 'policy-preview', value: result };
  }

  const executor = new StreamingToolExecutor();
  for await (const event of executor.run(context.tools.slice(0, 1), context.prompt)) {
    yield { type: 'tool-call', toolId: event.toolId, value: event.result };
  }

  const reply = buildExampleReply(context);
  let rendered = '';
  for (const token of reply.split(' ')) {
    rendered = rendered ? `${rendered} ${token}` : token;
    yield { type: 'assistant-delta', value: rendered };
    await delay(8);
  }

  yield { type: 'assistant-complete', value: reply };
}
