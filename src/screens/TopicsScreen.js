import React from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { ALL, DAY, key, TOPICS } from '../constants';
import { stamp } from '../dates';
import { Bar } from '../components/Common';
import { Glyph } from '../components/Icons';
import ProblemsList from '../components/ProblemsList';
import Row from '../components/Row';

export default function TopicsScreen({ user, data, update, stats, topic, setTopic, query, onOpenNote, onOpenLists, c, s }) {
  const q = query.trim().toLowerCase();
  const count = (list) => list.filter((p) => data.done[key(p)]).length;
  const solvedCount = ALL.filter((x) => data.done[key(x.p)]).length;
  const seed = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / DAY);
  const daily = ALL.map((_, i) => ALL[(seed * 131 + i) % ALL.length])
    .find((x) => x.p[3] < 2 && (!data.done[key(x.p)] || stamp(data.done[key(x.p)]) === stamp(Date.now())));

  if (q) {
    return (
      <ProblemsList
        items={ALL.filter((x) => x.p[2].toLowerCase().includes(q))}
        data={data}
        update={update}
        c={c}
        s={s}
        showTopic
        onOpenNote={onOpenNote}
        onOpenLists={onOpenLists}
        empty="Nothing found. Try a shorter word."
      />
    );
  }

  if (topic !== null) {
    const t = TOPICS[topic];
    return (
      <ProblemsList
        key={topic}
        items={t.p.map((p) => ({ p, topic: t.n }))}
        data={data}
        update={update}
        c={c}
        s={s}
        onOpenNote={onOpenNote}
        onOpenLists={onOpenLists}
        header={(
          <View style={s.card}>
            <Pressable onPress={() => setTopic(null)} style={s.back} accessibilityRole="button" accessibilityLabel="Back to all topics">
              <Glyph name="back" size={18} color={c.link} />
              <Text style={s.link}>All topics</Text>
            </Pressable>
            <Text style={s.h1}>{t.n}</Text>
            <Text style={s.meta}>{count(t.p)} of {t.p.length} solved</Text>
            <Bar value={count(t.p)} total={t.p.length} c={c} />
          </View>
        )}
      />
    );
  }

  return (
    <FlatList
      key="grid"
      data={TOPICS}
      numColumns={2}
      keyExtractor={(t) => t.n}
      columnWrapperStyle={{ gap: 10, paddingHorizontal: 12 }}
      contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
      ListHeaderComponent={(
        <View>
          <View style={s.card}>
            <Text style={s.h1}>Hi {user.name.split(' ')[0]}</Text>
            <Text style={s.meta}>{solvedCount} of {ALL.length} solved  ·  {stats.current} day streak{stats.today ? '' : '  ·  solve 1 today'}</Text>
            <Bar value={solvedCount} total={ALL.length} c={c} />
          </View>
          {daily ? (
            <View>
              <Text style={[s.h2, { marginHorizontal: 12, marginTop: 12 }]}>Question of the day</Text>
              <Row item={daily} data={data} update={update} c={c} s={s} showTopic onOpenNote={onOpenNote} onOpenLists={onOpenLists} />
            </View>
          ) : null}
        </View>
      )}
      renderItem={({ item, index }) => (
        <Pressable onPress={() => setTopic(index)} style={s.tile} accessibilityRole="button" accessibilityLabel={`${item.n}, ${count(item.p)} of ${item.p.length} solved`}>
          <Text style={s.tileName}>{item.n}</Text>
          <Text style={s.meta}>{count(item.p)}/{item.p.length} solved</Text>
          <Bar value={count(item.p)} total={item.p.length} c={c} />
        </Pressable>
      )}
    />
  );
}
