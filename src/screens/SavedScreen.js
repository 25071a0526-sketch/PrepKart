import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { ALL, BY_KEY, key } from '../constants';
import ProblemsList from '../components/ProblemsList';

export default function SavedScreen({ data, update, onOpenNote, onOpenLists, c, s }) {
  const [activeListId, setActiveListId] = useState('__saved__');
  const lists = Object.values(data.lists || {});

  const items = activeListId === '__saved__'
    ? ALL.filter((x) => data.saved[key(x.p)]).sort((a, b) => data.saved[key(b.p)] - data.saved[key(a.p)])
    : ((data.lists?.[activeListId]?.items || []).map((k) => BY_KEY.get(k)).filter(Boolean));

  const deleteList = (id, name) => {
    Alert.alert(`Delete "${name}"?`, 'Questions remain in your question bank.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          update((d) => {
            const next = { ...d.lists };
            delete next[id];
            return { ...d, lists: next };
          });
          setActiveListId('__saved__');
        },
      },
    ]);
  };

  return (
    <ProblemsList
      items={items}
      data={data}
      update={update}
      c={c}
      s={s}
      showTopic
      onOpenNote={onOpenNote}
      onOpenLists={onOpenLists}
      empty={activeListId === '__saved__' ? 'You have not saved any questions yet.' : 'This custom list is empty. Tap the list icon on any question to add it.'}
      header={(
        <View>
          <View style={s.card}>
            <View style={s.between}>
              <Text style={s.h1}>{activeListId === '__saved__' ? 'Saved questions' : (data.lists?.[activeListId]?.name || 'Custom list')}</Text>
              {activeListId !== '__saved__' && data.lists?.[activeListId] ? (
                <Pressable onPress={() => deleteList(activeListId, data.lists[activeListId].name)} style={s.small} accessibilityRole="button" accessibilityLabel="Delete custom list">
                  <Text style={[s.chipText, { color: c.hard }]}>Delete list</Text>
                </Pressable>
              ) : null}
            </View>
            <Text style={s.meta}>Tap the bookmark to save, or the list icon on any question to organize custom lists.</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            <Pressable
              onPress={() => setActiveListId('__saved__')}
              style={[s.chip, activeListId === '__saved__' && { backgroundColor: c.accent, borderColor: c.accent }]}
              accessibilityRole="button"
              accessibilityState={{ selected: activeListId === '__saved__' }}
            >
              <Text style={[s.chipText, activeListId === '__saved__' && { color: c.onAccent, fontWeight: '700' }]}>Saved</Text>
            </Pressable>
            {lists.map((l) => (
              <Pressable
                key={l.id}
                onPress={() => setActiveListId(l.id)}
                style={[s.chip, activeListId === l.id && { backgroundColor: c.accent, borderColor: c.accent }]}
                accessibilityRole="button"
                accessibilityState={{ selected: activeListId === l.id }}
              >
                <Text style={[s.chipText, activeListId === l.id && { color: c.onAccent, fontWeight: '700' }]}>
                  {l.name} ({(l.items || []).length})
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    />
  );
}
