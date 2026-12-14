import React, { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { key, PLATFORMS } from '../constants';
import { Chips } from './Common';
import Row from './Row';

export default function ProblemsList({ items, data, update, c, s, header, showTopic, empty, onOpenNote, onOpenLists }) {
  const [level, setLevel] = useState(-1);
  const [pf, setPf] = useState('');
  const [status, setStatus] = useState('');
  const list = items.filter(({ p }) => (level < 0 || p[3] === level) && (!pf || p[0] === pf) && (!status || (status === 'done') === !!data.done[key(p)]));

  return (
    <FlatList
      data={list}
      keyExtractor={(x) => key(x.p)}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={12}
      ListHeaderComponent={(
        <View>
          {header}
          <Chips c={c} s={s} value={level} onChange={setLevel} options={[[-1, 'All levels'], [0, 'Easy'], [1, 'Medium'], [2, 'Hard']]} />
          <Chips c={c} s={s} value={pf} onChange={setPf} options={[['', 'All platforms'], ...Object.entries(PLATFORMS).map(([id, v]) => [id, v.name])]} />
          <Chips c={c} s={s} value={status} onChange={setStatus} options={[['', 'Any status'], ['todo', 'To do'], ['done', 'Solved']]} />
        </View>
      )}
      ListEmptyComponent={<Text style={s.empty}>{items.length ? 'No problems match these filters. Clear one to see more.' : empty}</Text>}
      renderItem={({ item }) => (
        <Row item={item} data={data} update={update} c={c} s={s} showTopic={showTopic} onOpenNote={onOpenNote} onOpenLists={onOpenLists} />
      )}
    />
  );
}
