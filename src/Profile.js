import React, { useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { lastDays } from './dates';
import { ADAPTER_INFO, canSync, isAdapterEnabled } from './sync';

function formatLastSynced(ts) {
  if (!ts) return '';
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(ts).toLocaleDateString();
}

export default function Profile({ user, data, setData, stats, topics, platforms, Icon, onSync, syncing, errors, sample, setSample, onSignOut, onDeleteAccount, open, c, s }) {
  const days = lastDays(17 * 7);
  const [picked, setPicked] = useState(null);
  const color = (n) => (!n ? c.line : n < 2 ? '#FFD591' : n < 4 ? '#FFB74D' : n < 6 ? '#F08C00' : '#B35F00');
  const covered = topics.filter((t) => stats.covered[t.n]).length;
  const yearSubmissions = lastDays(365).reduce((a, d) => a + (stats.calendar[d] || 0), 0);
  const badges = [
    ['First solve', stats.total >= 1], ['50 solved', stats.total >= 50], ['200 solved', stats.total >= 200], ['500 solved', stats.total >= 500],
    ['7 day streak', stats.longest >= 7], ['30 day streak', stats.longest >= 30], ['10 topics', covered >= 10], ['All topics', covered === topics.length],
  ];
  const max = Math.max(1, ...stats.levels);
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 16 }} keyboardShouldPersistTaps="handled">
      <View style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
        {user.photo ? <Image source={{ uri: user.photo }} style={s.avatar} /> : <View style={[s.avatar, s.avatarBlank]}><Text style={s.avatarText}>{user.name[0].toUpperCase()}</Text></View>}
        <View style={{ flex: 1 }}><Text style={s.h1}>{user.name}</Text><Text style={s.meta}>{user.email || 'Guest profile on this phone'}</Text></View>
      </View>

      {Platform.OS === 'web' ? (
        <Pressable style={[s.card, { borderWidth: 1, borderColor: c.accent }]} onPress={() => setSample(!sample)} accessibilityRole="button">
          <Text style={s.link}>{sample ? 'Showing made-up sample data. Tap to hide.' : 'Preview with sample platform data'}</Text>
          <Text style={s.meta}>Platforms can only be reached from the installed app.</Text>
        </Pressable>) : null}

      <View style={s.card}>
        <Text style={s.meta}>Total solved on all platforms</Text>
        <Text style={s.huge}>{stats.total}</Text>
        {['Easy', 'Medium', 'Hard'].map((name, i) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={[s.meta, { width: 56, color: [c.easy, c.medium, c.hard][i], fontWeight: '700' }]}>{name}</Text>
            <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: c.line }}><View style={{ height: 8, borderRadius: 4, width: `${(100 * stats.levels[i]) / max}%`, backgroundColor: [c.easy, c.medium, c.hard][i] }} /></View>
            <Text style={[s.meta, { width: 36, textAlign: 'right' }]}>{stats.levels[i]}</Text>
          </View>))}
        <Text style={s.meta}>Easy, Medium and Hard count questions ticked in PrepKart.</Text>
      </View>

      <View style={s.statRow}>
        {[['Current streak', stats.current], ['Longest streak', stats.longest], ['Topics covered', `${covered}/${topics.length}`]].map(([l, v]) => <View key={l} style={s.stat}><Text style={s.statNum}>{v}</Text><Text style={s.meta}>{l}</Text></View>)}
      </View>

      <View style={s.card}>
        <Text style={s.h2}>{yearSubmissions} submissions in the past year</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'column', flexWrap: 'wrap', height: 7 * 17, gap: 3 }}>
            {days.map((d) => <Pressable key={d} onPress={() => setPicked(d)} accessibilityLabel={`${d}: ${stats.calendar[d] || 0} submissions`} style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: color(stats.calendar[d]) }} />)}
          </View>
        </ScrollView>
        <Text style={s.meta}>{picked ? `${picked}: ${stats.calendar[picked] || 0} submissions` : 'Last 17 weeks. Tap a day to see its count.'}</Text>
      </View>

      <View style={s.card}>
        <Text style={s.h2}>Linked platforms</Text>
        {Object.entries(platforms).map(([id, pf]) => {
          const p = stats.per[id]; const info = sample ? undefined : data.sync[id];
          const enabled = isAdapterEnabled(id, data.disabledAdapters);
          const metaInfo = ADAPTER_INFO[id];
          const top = Object.entries(p.topics).sort((a, b) => b[1] - a[1]).slice(0, 6);
          return (
            <View key={id} style={s.platform}>
              <View style={s.handle}>
                <View style={s.logo}><Icon id={id} size={22} color={pf.color} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.title}>{pf.name}</Text>
                  <Text style={s.meta}>
                    {!canSync(id) ? 'Counted from your ticks' : !enabled ? 'Sync disabled' : p.linked && info?.syncedAt ? `Synced ${formatLastSynced(info.syncedAt)}` : p.linked ? 'Linked' : 'Not linked'}
                  </Text>
                  {metaInfo ? <Text style={[s.meta, { fontSize: 11 }]}>{metaInfo.note}</Text> : null}
                </View>
                {canSync(id) ? (
                  <Switch
                    value={enabled}
                    onValueChange={(val) => setData((d) => ({ ...d, disabledAdapters: { ...d.disabledAdapters, [id]: !val } }))}
                    accessibilityLabel={`Enable ${pf.name} sync`}
                    trackColor={{ false: c.line, true: c.accent }}
                  />
                ) : null}
                <Text style={s.statNum}>{p.total}</Text>
              </View>
              <View style={s.handle}>
                <TextInput value={data.handles[id] || ''} placeholder={`${pf.name} username`} placeholderTextColor={c.mute} autoCapitalize="none" autoCorrect={false} style={s.input}
                  onChangeText={(v) => setData((d) => { const sync = { ...d.sync }; delete sync[id]; return { ...d, sync, handles: { ...d.handles, [id]: v.trim() } }; })} />
                {canSync(id) ? (
                  <Pressable disabled={!enabled || !data.handles[id] || syncing === id} onPress={() => onSync(id)} style={[s.small, { backgroundColor: c.accent, borderColor: c.accent }, (!enabled || !data.handles[id]) && { opacity: 0.4 }]}>
                    <Text style={[s.chipText, { color: c.onAccent, fontWeight: '700' }]}>{syncing === id ? 'Syncing' : info ? 'Refresh' : 'Link'}</Text>
                  </Pressable>) : null}
                <Pressable disabled={!data.handles[id]} onPress={() => open(pf.profile(encodeURIComponent(data.handles[id])))} style={[s.small, !data.handles[id] && { opacity: 0.4 }]}><Text style={s.chipText}>Open</Text></Pressable>
              </View>
              {errors[id] ? <Text style={{ color: c.hard, fontSize: 12.5 }}>{errors[id]}</Text> : null}
              {info && info.partial ? <Text style={s.meta}>Only the latest solves could be read.</Text> : null}
              {top.length ? <View style={s.tags}>{top.map(([t, n]) => <View key={t} style={s.tag}><Text style={s.meta}>{t}  {n}</Text></View>)}</View> : null}
            </View>);
        })}
      </View>

      <View style={s.card}>
        <Text style={s.h2}>Badges</Text>
        <View style={s.tags}>{badges.map(([name, got]) => <View key={name} style={[s.tag, got && { backgroundColor: c.accent }]}><Text style={[s.meta, got && { color: c.onAccent, fontWeight: '700' }]}>{name}</Text></View>)}</View>
      </View>

      <Pressable onPress={onSignOut} style={[s.card, { alignItems: 'center' }]} accessibilityRole="button"><Text style={[s.link, { color: c.hard }]}>Sign out</Text></Pressable>
      <Pressable
        onPress={() => Alert.alert(
          'Delete account and all data?',
          'This permanently deletes your cloud profile, saved questions, notes, and local progress on this device.',
          [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onDeleteAccount }],
        )}
        style={[s.card, { alignItems: 'center', marginBottom: 12 }]}
        accessibilityRole="button"
      >
        <Text style={[s.link, { color: c.hard }]}>Delete account & data</Text>
      </Pressable>
    </ScrollView>
  );
}
