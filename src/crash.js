import React from 'react';
import { Pressable, Text, View } from 'react-native';

const recentErrors = [];

export function reportCrash(error, context = 'runtime') {
  const entry = {
    at: new Date().toISOString(),
    context,
    message: error?.message || String(error),
  };
  recentErrors.push(entry);
  if (recentErrors.length > 20) recentErrors.shift();
  if (__DEV__) console.error(`[PrepKart Crash:${context}]`, error);
}

export function installGlobalErrorHandler() {
  try {
    const g = globalThis;
    if (g.ErrorUtils && typeof g.ErrorUtils.getGlobalHandler === 'function') {
      const prev = g.ErrorUtils.getGlobalHandler();
      g.ErrorUtils.setGlobalHandler((err, isFatal) => {
        reportCrash(err, isFatal ? 'fatal' : 'global');
        if (prev) prev(err, isFatal);
      });
    }
  } catch (e) {}
}

export class CrashBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    reportCrash(error, 'boundary');
  }

  render() {
    if (this.state.error) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#0F1B2D', gap: 12 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '800' }}>Something went wrong</Text>
          <Text style={{ color: '#A9B6C9', textAlign: 'center' }}>{this.state.error.message || 'Unexpected error'}</Text>
          <Pressable
            onPress={() => this.setState({ error: null })}
            style={{ backgroundColor: '#FFA41C', paddingHorizontal: 18, paddingVertical: 12, borderRadius: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Reload screen"
          >
            <Text style={{ color: '#1F1300', fontWeight: '800' }}>Reload</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}
