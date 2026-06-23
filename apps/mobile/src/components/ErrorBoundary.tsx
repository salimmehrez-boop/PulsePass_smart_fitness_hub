import React from 'react';
import { View, StyleSheet } from 'react-native';
import { kineticTokens, Typography } from '@pulsepass/ui';

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Typography variant="title">Une erreur est survenue</Typography>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            {this.state.error?.message ?? 'Erreur inconnue'}
          </Typography>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: kineticTokens.colors.background,
    gap: 12,
  },
});
