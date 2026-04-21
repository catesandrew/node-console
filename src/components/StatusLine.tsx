import React from 'react';
import { Box, Text } from 'ink';
import { useAppState } from '../state/AppState.js';
import { useMetrics } from './App.js';

export function StatusLine(): React.ReactElement {
  const cwd = useAppState(state => state.cwd);
  const status = useAppState(state => state.statusLine);
  const mode = useAppState(state => state.mode);
  const metrics = useMetrics();

  return (
    <Box justifyContent="space-between">
      <Text color="gray">{cwd}</Text>
      <Text color="cyan">
        {mode} | {status} | {metrics.averageFps.toFixed(0)}fps
      </Text>
    </Box>
  );
}
