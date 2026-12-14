import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { key, LEVELS, openUrl, PLATFORMS } from '../constants';
import { Glyph, Icon } from './Icons';

export default function Row({ item, data, update, c, s, showTopic, onRevise, onOpenNote, onOpenLists }) {
  const { p, topic } = item;
  const k = key(p);
  const pf = PLATFORMS[p[0]];
  const done = !!data.done[k];
  const saved = !!data.saved[k];
  const hasNote = !!(data.notes && data.notes[k] && data.notes[k].trim());

  const toggleDone = () => update((d) => {
    const next = { ...d.done };
    if (next[k]) delete next[k]; else next[k] = Date.now();
    return { ...d, done: next };
  });

  const toggleSave = () => update((d) => {
    const next = { ...d.saved };
    if (next[k]) delete next[k]; else next[k] = Date.now();
    return { ...d, saved: next };
  });

  return (
    <View style={s.row}>
      <Pressable
        onPress={toggleDone}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`Solved ${p[2]}`}
        style={s.touchTarget}
      >
        <View style={[s.box, done && { backgroundColor: c.easy, borderColor: c.easy }]}>
          {done ? <Glyph name="check" size={16} color="#fff" /> : null}
        </View>
      </Pressable>

      <Pressable onPress={() => openUrl(pf.url(p[1]))} accessibilityRole="link" accessibilityLabel={`Open ${p[2]} on ${pf.name}`} style={s.rowMain}>
        <View style={s.logo}><Icon id={p[0]} size={22} color={pf.color} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{p[2]}</Text>
          <Text style={s.meta}>
            <Text style={{ color: [c.easy, c.medium, c.hard][p[3]], fontWeight: '700' }}>{LEVELS[p[3]]}</Text>
            {`  ${pf.name}${showTopic ? `  ·  ${topic}` : ''}`}
          </Text>
        </View>
      </Pressable>

      {onRevise ? (
        <Pressable onPress={onRevise} style={s.small} accessibilityRole="button" accessibilityLabel={`Mark ${p[2]} as revised`}>
          <Text style={s.chipText}>Revised</Text>
        </Pressable>
      ) : null}

      {onOpenNote ? (
        <Pressable onPress={() => onOpenNote(item)} style={s.touchTarget} accessibilityRole="button" accessibilityLabel={hasNote ? `Edit note for ${p[2]}` : `Add note for ${p[2]}`}>
          <Glyph name="note" size={18} color={hasNote ? c.accent : c.mute} />
        </Pressable>
      ) : null}

      {onOpenLists ? (
        <Pressable onPress={() => onOpenLists(item)} style={s.touchTarget} accessibilityRole="button" accessibilityLabel={`Add ${p[2]} to custom list`}>
          <Glyph name="list" size={18} color={c.mute} />
        </Pressable>
      ) : null}

      <Pressable onPress={toggleSave} style={s.touchTarget} accessibilityRole="button" accessibilityLabel={saved ? `Remove ${p[2]} from saved` : `Save ${p[2]}`}>
        <Glyph name="mark" color={saved ? c.accent : c.mute} outline={!saved} />
      </Pressable>
    </View>
  );
}
