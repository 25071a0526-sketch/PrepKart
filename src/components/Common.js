import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { PLATFORMS } from '../constants';
import { Icon } from './Icons';

export function Bar({ value, total, c }) {
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' }}>
      <View style={{ height: 6, width: `${total ? (100 * value) / total : 0}%`, backgroundColor: c.accent }} />
    </View>
  );
}

export function Chips({ options, value, onChange, c, s }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {options.map(([v, label]) => (
        <Pressable
          key={String(v)}
          onPress={() => onChange(v)}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ selected: v === value }}
          style={[s.chip, v === value && { backgroundColor: c.accent, borderColor: c.accent }]}
        >
          {PLATFORMS[v] ? <Icon id={v} size={14} color={v === value ? c.onAccent : c.text} /> : null}
          <Text style={[s.chipText, v === value && { color: c.onAccent, fontWeight: '700' }]}>{label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function StateCard({ loading, error, empty, onRetry, c, s }) {
  if (loading) {
    return (
      <View style={[s.card, { alignItems: 'center', padding: 28 }]}>
        <ActivityIndicator color={c.accent} />
        <Text style={s.meta}>Loading...</Text>
      </View>
    );
  }
  if (error) {
    return (
      <View style={[s.card, { alignItems: 'center', padding: 24 }]}>
        <Text style={[s.h2, { color: c.hard }]}>Something went wrong</Text>
        <Text style={[s.meta, { textAlign: 'center' }]}>{error}</Text>
        {onRetry ? (
          <Pressable onPress={onRetry} style={[s.small, { borderColor: c.accent }]} accessibilityRole="button" accessibilityLabel="Retry">
            <Text style={s.link}>Retry</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  if (empty) {
    return <Text style={s.empty}>{empty}</Text>;
  }
  return null;
}
