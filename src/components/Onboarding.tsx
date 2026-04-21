import React from 'react';
import { Box, Text } from 'ink';

export function Onboarding(): React.ReactElement {
  return (
    <Box flexDirection="column" borderStyle="round" padding={1}>
      <Text color="cyan">Welcome</Text>
      <Text>This is a replaceable onboarding example.</Text>
      <Text>Keep the first-run gate, replace the product-specific copy.</Text>
    </Box>
  );
}
