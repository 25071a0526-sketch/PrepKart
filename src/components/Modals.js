import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { key } from '../constants';
import { Glyph } from './Icons';

export function NoteModal({ item, note, onSave, onClose, c, s }) {
  const [text, setText] = useState(note || '');
  useEffect(() => { setText(note || ''); }, [item, note]);
  if (!item) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.modalBackdrop}>
        <View style={s.modalCard}>
          <Text style={s.h2}>Private note</Text>
          <Text style={s.meta}>{item.p[2]}</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Write key idea, edge cases, or complexity..."
            placeholderTextColor={c.mute}
            multiline
            style={s.noteInput}
            accessibilityLabel="Private note text"
          />
          <View style={[s.between, { justifyContent: 'flex-end' }]}>
            <Pressable onPress={onClose} style={s.small} accessibilityRole="button" accessibilityLabel="Cancel note">
              <Text style={s.chipText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => { onSave(key(item.p), text.trim()); onClose(); }}
              style={[s.small, { backgroundColor: c.accent, borderColor: c.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Save note"
            >
              <Text style={[s.chipText, { color: c.onAccent, fontWeight: '700' }]}>Save</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ListsModal({ item, lists, onToggleItem, onCreateList, onClose, c, s }) {
  const [name, setName] = useState('');
  if (!item) return null;
  const k = key(item.p);
  const entries = Object.values(lists || {});

  const handleCreate = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreateList(trimmed, k);
    setName('');
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.modalBackdrop}>
        <View style={s.modalCard}>
          <Text style={s.h2}>Add to list</Text>
          <Text style={s.meta}>{item.p[2]}</Text>
          <ScrollView style={{ maxHeight: 200 }}>
            {entries.length === 0 ? <Text style={s.meta}>No custom lists yet. Create one below.</Text> : null}
            {entries.map((l) => {
              const checked = (l.items || []).includes(k);
              return (
                <Pressable
                  key={l.id}
                  onPress={() => onToggleItem(l.id, k)}
                  style={[s.handle, { minHeight: 48 }]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  accessibilityLabel={`Toggle ${l.name}`}
                >
                  <View style={[s.box, checked && { backgroundColor: c.accent, borderColor: c.accent }]}>
                    {checked ? <Glyph name="check" size={16} color={c.onAccent} /> : null}
                  </View>
                  <Text style={[s.title, { flex: 1 }]}>{l.name}</Text>
                  <Text style={s.meta}>{(l.items || []).length}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <View style={s.handle}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="New list name"
              placeholderTextColor={c.mute}
              style={s.input}
              accessibilityLabel="New list name"
            />
            <Pressable
              onPress={handleCreate}
              style={[s.small, { backgroundColor: c.accent, borderColor: c.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Create list"
            >
              <Text style={[s.chipText, { color: c.onAccent, fontWeight: '700' }]}>Create</Text>
            </Pressable>
          </View>
          <Pressable onPress={onClose} style={[s.small, { alignSelf: 'flex-end' }]} accessibilityRole="button" accessibilityLabel="Done">
            <Text style={s.chipText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export function TimePickerModal({ visible, hour, minute, onSave, onClose, c, s }) {
  const [h, setH] = useState(hour ?? 20);
  const [m, setM] = useState(minute ?? 0);
  useEffect(() => { setH(hour ?? 20); setM(minute ?? 0); }, [hour, minute, visible]);
  if (!visible) return null;

  const pad = (n) => String(n).padStart(2, '0');
  const stepH = (d) => setH((v) => (v + d + 24) % 24);
  const stepM = (d) => setM((v) => (v + d + 60) % 60);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.modalBackdrop}>
        <View style={s.modalCard}>
          <Text style={s.h2}>Daily reminder time</Text>
          <Text style={s.meta}>We only notify you if you have not solved a problem that day.</Text>
          <View style={[s.between, { justifyContent: 'center', gap: 24, paddingVertical: 8 }]}>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Pressable onPress={() => stepH(1)} style={s.small} accessibilityRole="button" accessibilityLabel="Increase hour"><Text style={s.h2}>+</Text></Pressable>
              <Text style={s.huge}>{pad(h)}</Text>
              <Pressable onPress={() => stepH(-1)} style={s.small} accessibilityRole="button" accessibilityLabel="Decrease hour"><Text style={s.h2}>-</Text></Pressable>
            </View>
            <Text style={s.huge}>:</Text>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Pressable onPress={() => stepM(5)} style={s.small} accessibilityRole="button" accessibilityLabel="Increase minute"><Text style={s.h2}>+</Text></Pressable>
              <Text style={s.huge}>{pad(m)}</Text>
              <Pressable onPress={() => stepM(-5)} style={s.small} accessibilityRole="button" accessibilityLabel="Decrease minute"><Text style={s.h2}>-</Text></Pressable>
            </View>
          </View>
          <View style={[s.between, { justifyContent: 'flex-end' }]}>
            <Pressable onPress={onClose} style={s.small} accessibilityRole="button" accessibilityLabel="Cancel time"><Text style={s.chipText}>Cancel</Text></Pressable>
            <Pressable
              onPress={() => { onSave(h, m); onClose(); }}
              style={[s.small, { backgroundColor: c.accent, borderColor: c.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Save reminder time"
            >
              <Text style={[s.chipText, { color: c.onAccent, fontWeight: '700' }]}>Save</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
