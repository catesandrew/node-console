import React, { createContext, useContext } from 'react';
import { Box } from 'ink';
import { AppStateProvider } from '../state/AppState.js';

interface Metrics {
  averageFps: number;
  lowPercentileFps: number;
}

const MetricsContext = createContext<Metrics>({
  averageFps: 60,
  lowPercentileFps: 52
});

export function useMetrics(): Metrics {
  return useContext(MetricsContext);
}

export function App(props: {
  initialCwd: string;
  startupNotes: string[];
  theme: 'amber' | 'cyan';
  children: React.ReactNode;
}): React.ReactElement {
  const metrics = {
    averageFps: 60,
    lowPercentileFps: 54
  };

  return (
    <MetricsContext.Provider value={metrics}>
      <AppStateProvider cwd={props.initialCwd}>
        <Box flexDirection="column">{props.children}</Box>
      </AppStateProvider>
    </MetricsContext.Provider>
  );
}
