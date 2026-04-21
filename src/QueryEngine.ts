import { getCommands } from './commands.js';
import { assembleToolPool } from './tools.js';
import { query } from './query.js';
import type { ChatMode, MessageRecord, QueryEvent } from './types.js';

export interface SubmitTurnArgs {
  prompt: string;
  mode: ChatMode;
}

export interface SubmitTurnResult {
  events: QueryEvent[];
  messages: MessageRecord[];
}

export class QueryEngine {
  async submitTurn(args: SubmitTurnArgs): Promise<SubmitTurnResult> {
    const events: QueryEvent[] = [];
    const messages: MessageRecord[] = [];
    const commands = getCommands();
    const tools = assembleToolPool();

    for await (const event of query({
      prompt: args.prompt,
      mode: args.mode,
      commands,
      tools
    })) {
      events.push(event);
    }

    const complete = [...events].reverse().find((event: QueryEvent) => event.type === 'assistant-complete');
    if (complete && complete.type === 'assistant-complete') {
      messages.push({
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: complete.value,
        createdAt: new Date().toISOString()
      });
    }

    return { events, messages };
  }
}
