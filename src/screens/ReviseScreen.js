import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ALL, DAY, key, TOPICS } from '../constants';
import { stamp } from '../dates';
import { getWeakTopics } from '../stats';
import { Bar } from '../components/Common';
import Row from '../components/Row';

export default function ReviseScreen({ data, update, onSelectTopic, onOpenNote, onOpenLists, c, s }) {
  const solved = ALL.filter((x) => data.done[key(x.p)]);
  const due = solved.filter((x) => Date.now() - (data.rev[key(x.p)] || data.done[key(x.p)]) >= 7 * DAY);
  const count = (list) => list.filter((p) => data.done[key(p)]).length;
  const { weakTopics, suggestions } = getWeakTopics(TOPICS, data.done, 3, 5);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 16 }}>
      <View style={s.card}>
        <Text style={s.h2}>Weak topics — 5 suggested questions</Text>
        {weakTopics.length ? (
          <View style={s.tags}>
            {weakTopics.map((wt) => (
              <View key={wt.name} style={s.tag}>
                <Text style={s.meta}>{wt.name} ({wt.solvedCount}/{wt.total})</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={s.meta}>You have solved every topic in the bank.</Text>
        )}
      </View>
      {suggestions.map((x) => (
        <Row
          key={`weak-${key(x.p)}`}
          item={x}
          data={data}
          update={update}
          c={c}
          s={s}
          showTopic
          onOpenNote={onOpenNote}
          onOpenLists={onOpenLists}
        />
      ))}

      <View style={s.card}>
        <Text style={s.h2}>Time to revise</Text>
        {due.length ? null : <Text style={s.meta}>Questions you solved 7 or more days ago appear here.</Text>}
      </View>
      {due.slice(0, 20).map((x) => (
        <Row
          key={key(x.p)}
          item={x}
          data={data}
          update={update}
          c={c}
          s={s}
          showTopic
          onOpenNote={onOpenNote}
          onOpenLists={onOpenLists}
          onRevise={() => update((d) => ({ ...d, rev: { ...d.rev, [key(x.p)]: Date.now() }, days: { ...d.days, [stamp(Date.now())]: 1 } }))}
        />
      ))}

      <View style={s.card}>
        <Text style={s.h2}>Topic by topic</Text>
        {TOPICS.map((t, i) => (
          <Pressable
            key={t.n}
            onPress={() => onSelectTopic(i)}
            style={{ gap: 4, paddingVertical: 8, minHeight: 48, justifyContent: 'center' }}
            accessibilityRole="button"
            accessibilityLabel={`${t.n}, ${count(t.p)} of ${t.p.length} solved`}
          >
            <View style={s.between}>
              <Text style={s.link}>{t.n}</Text>
              <Text style={s.meta}>{count(t.p)}/{t.p.length}</Text>
            </View>
            <Bar value={count(t.p)} total={t.p.length} c={c} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
