import React, { useMemo, useRef, useState } from 'react';
import { Box, Text, useApp } from 'ink';
import { QueryEngine } from '../QueryEngine.js';
import { getCommands } from '../commands.js';
import { assembleToolPool } from '../tools.js';
import { useAppState, useAppStateStore } from '../state/AppState.js';
import { useInput } from '../ink/hooks/use-input.js';
import { useKeybinding } from '../hooks/useKeybinding.js';
import { FullscreenLayout } from '../components/FullscreenLayout.js';
import { VirtualMessageList } from '../components/VirtualMessageList.js';
import { PromptInputHelpMenu } from '../components/PromptInput/PromptInputHelpMenu.js';
import { PromptInputFooter } from '../components/PromptInput/PromptInputFooter.js';
import { StatusLine } from '../components/StatusLine.js';
import { OffscreenFreeze } from '../components/OffscreenFreeze.js';
import { useScrollKeybindingHandler } from '../components/ScrollKeybindingHandler.js';
import type { ChatMode, SlashCommandDefinition } from '../types.js';

function cycleMode(mode: ChatMode): ChatMode {
  return mode === 'chat' ? 'bash' : mode === 'bash' ? 'command' : 'chat';
}

function findCommand(prompt: string, commands: SlashCommandDefinition[]): SlashCommandDefinition | undefined {
  if (!prompt.startsWith('/')) {
    return undefined;
  }

  const commandId = prompt.slice(1).trim().split(/\s+/)[0];
  return commands.find(command => command.id === commandId);
}

export function REPL(props: {
  initialPrompt: string;
}): React.ReactElement {
  const { exit } = useApp();
  const store = useAppStateStore();
  const mode = useAppState(state => state.mode);
  const messages = useAppState(state => state.messages);
  const transcriptOpen = useAppState(state => state.transcriptOpen);
  const helpOpen = useAppState(state => state.helpOpen);
  const commands = useMemo(() => getCommands(), []);
  const tools = useMemo(() => assembleToolPool(), []);
  const engineRef = useRef(new QueryEngine());
  const [prompt, setPrompt] = useState(props.initialPrompt);
  const [scrollOffset, setScrollOffset] = useState(0);

  const resolveAction = useKeybinding();

  useScrollKeybindingHandler({
    onScrollUp() {
      setScrollOffset(current => Math.max(0, current - 1));
    },
    onScrollDown() {
      setScrollOffset(current => Math.min(messages.length, current + 1));
    }
  });

  async function submitPrompt(): Promise<void> {
    const trimmed = prompt.trim();
    if (!trimmed) {
      return;
    }

    store.setState(current => ({
      ...current,
      promptValue: trimmed,
      statusLine: 'Running query',
      messages: [
        ...current.messages,
        {
          id: `user-${Date.now()}`,
          role: 'user',
          content: trimmed,
          createdAt: new Date().toISOString()
        }
      ]
    }));

    const matchedCommand = findCommand(trimmed, commands);
    if (matchedCommand) {
      const commandResult = await matchedCommand.run({
        prompt: trimmed,
        updateStatus: status => store.setState({ statusLine: status })
      });
      store.setState(current => ({
        ...current,
        statusLine: `Command: /${matchedCommand.id}`,
        messages: [
          ...current.messages,
          {
            id: `command-${Date.now()}`,
            role: 'tool',
            content: commandResult,
            createdAt: new Date().toISOString()
          }
        ]
      }));
      setPrompt('');
      return;
    }

    const result = await engineRef.current.submitTurn({
      prompt: trimmed,
      mode
    });

    store.setState(current => ({
      ...current,
      statusLine: 'Ready',
      messages: [...current.messages, ...result.messages]
    }));
    setPrompt('');
  }

  useInput(event => {
    const action = resolveAction(event);

    switch (action) {
      case 'submit':
        void submitPrompt();
        return;
      case 'exit':
        exit();
        return;
      case 'interrupt':
        store.setState({ statusLine: 'Interrupted example work' });
        return;
      case 'redraw':
        store.setState({ statusLine: 'Redraw requested' });
        return;
      case 'toggle-transcript':
        store.setState(current => ({ ...current, transcriptOpen: !current.transcriptOpen }));
        return;
      case 'toggle-help':
        store.setState(current => ({ ...current, helpOpen: !current.helpOpen }));
        return;
      case 'cycle-mode':
        store.setState(current => ({
          ...current,
          mode: cycleMode(current.mode),
          statusLine: `Mode: ${cycleMode(current.mode)}`
        }));
        return;
      case 'open-model':
        setPrompt('/model');
        return;
      case 'open-config':
        setPrompt('/config');
        return;
      default:
        break;
    }

    if (event.key === 'backspace' || event.input === '\u007f') {
      setPrompt(current => current.slice(0, -1));
      return;
    }

    if (!event.ctrl && !event.meta && event.input && event.input >= ' ') {
      setPrompt(current => current + event.input);
    }
  });

  return (
    <FullscreenLayout
      transcript={
        <Box flexDirection="column">
          <StatusLine />
          {transcriptOpen ? <VirtualMessageList messages={messages} offset={scrollOffset} viewportSize={12} /> : null}
          <OffscreenFreeze active={helpOpen}>
            {helpOpen ? <PromptInputHelpMenu /> : null}
          </OffscreenFreeze>
        </Box>
      }
      footer={
        <Box flexDirection="column">
          <Text color="green">{`> ${prompt || 'Type a prompt or /help'}`}</Text>
          <PromptInputFooter showHelpHint />
        </Box>
      }
    />
  );
}
