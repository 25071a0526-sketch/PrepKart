import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, FlatList, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path } from 'react-native-svg';
import TOPICS from './src/data.json';
import ICONS from './src/icons.json';
import { light, dark } from './src/theme';
import { signInWithGoogle, signOutGoogle } from './src/auth';
import { stamp } from './src/dates';
import { isAdapterEnabled, shouldAutoSync, syncPlatform } from './src/sync';
import { summarize } from './src/stats';
import { EMPTY_DATA, mergeUserData } from './src/merge';
import { deleteCloudAccountAndData, loadCloudUserData, saveCloudUserData } from './src/cloud';
import Profile from './src/Profile';

const PLATFORMS = {
  L: { name: 'LeetCode', color: '#FFA116', url: (s) => `https://leetcode.com/problems/${s}/`, profile: (h) => `https://leetcode.com/u/${h}/` },
  F: { name: 'Codeforces', color: '#1F8ACB', url: (s) => { const [, c, i] = s.match(/^(\d+)(.+)$/); return `https://codeforces.com/problemset/problem/${c}/${i}`; }, profile: (h) => `https://codeforces.com/profile/${h}` },
  C: { name: 'CodeChef', color: '#5B4638', url: (s) => `https://www.codechef.com/problems/${s}`, profile: (h) => `https://www.codechef.com/users/${h}` },
  R: { name: 'HackerRank', color: '#00A84F', url: (s) => `https://www.hackerrank.com/challenges/${s}/problem`, profile: (h) => `https://www.hackerrank.com/profile/${h}` },
  E: { name: 'HackerEarth', color: '#2C3454', url: (s) => `https://www.hackerearth.com/practice/${s}/`, profile: (h) => `https://www.hackerearth.com/@${h}/` },
};
const LEVELS = ['Easy', 'Medium', 'Hard'];
const key = (p) => `${p[0]}:${p[1]}`;
const ALL = TOPICS.flatMap((t) => t.p.map((p) => ({ p, topic: t.n })));
const BY_KEY = new Map(ALL.map((x) => [key(x.p), x]));
import { sampleSync } from './src/sample';
const EMPTY = EMPTY_DATA;
const DAY = 864e5;
const open = (url) => Linking.openURL(url).catch(() => Alert.alert('Could not open the link', url));

function Icon({ id, size = 20, color }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICONS[id]} fill={color} /></Svg>;
}
const GLYPH = {
  home: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z',
  mark: 'M6 3h12v18l-6-4-6 4z',
  chart: 'M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z',
  user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-9 9c0-4 4-7 9-7s9 3 9 7z',
  search: 'M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
  check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z',
};
function Glyph({ name, size = 22, color, outline }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={GLYPH[name]} fill={outline ? 'none' : color} stroke={outline ? color : 'none'} strokeWidth={2} strokeLinejoin="round" /></Svg>;
}

function Bar({ value, total, c }) {
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' }}><View style={{ height: 6, width: `${total ? (100 * value) / total : 0}%`, backgroundColor: c.accent }} /></View>;
}
function Chips({ options, value, onChange, c, s }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {options.map(([v, label]) => (
        <Pressable key={String(v)} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: v === value }} style={[s.chip, v === value && { backgroundColor: c.accent, borderColor: c.accent }]}>
          {PLATFORMS[v] ? <Icon id={v} size={14} color={v === value ? c.onAccent : c.text} /> : null}
          <Text style={[s.chipText, v === value && { color: c.onAccent, fontWeight: '700' }]}>{label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Row({ item, data, update, c, s, showTopic, onRevise }) {
  const { p, topic } = item; const k = key(p); const pf = PLATFORMS[p[0]];
  const done = !!data.done[k]; const saved = !!data.saved[k];
  const toggleDone = () => update((d) => {
    const next = { ...d.done };
    if (next[k]) delete next[k]; else next[k] = Date.now();
    return { ...d, done: next };
  });
  const toggleSave = () => update((d) => { const next = { ...d.saved }; if (next[k]) delete next[k]; else next[k] = Date.now(); return { ...d, saved: next }; });
  return (
    <View style={s.row}>
      <Pressable onPress={toggleDone} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`Solved ${p[2]}`} style={[s.box, done && { backgroundColor: c.easy, borderColor: c.easy }]}>
        {done ? <Glyph name="check" size={16} color="#fff" /> : null}
      </Pressable>
      <Pressable onPress={() => open(pf.url(p[1]))} accessibilityRole="link" accessibilityLabel={`Open ${p[2]} on ${pf.name}`} style={s.rowMain}>
        <View style={s.logo}><Icon id={p[0]} size={22} color={pf.color} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{p[2]}</Text>
          <Text style={s.meta}><Text style={{ color: [c.easy, c.medium, c.hard][p[3]], fontWeight: '700' }}>{LEVELS[p[3]]}</Text>  {pf.name}{showTopic ? `  ·  ${topic}` : ''}</Text>
        </View>
      </Pressable>
      {onRevise ? <Pressable onPress={onRevise} style={s.small}><Text style={s.chipText}>Revised</Text></Pressable> : null}
      <Pressable onPress={toggleSave} hitSlop={8} accessibilityRole="button" accessibilityLabel={saved ? `Remove ${p[2]} from saved` : `Save ${p[2]}`}>
        <Glyph name="mark" color={saved ? c.accent : c.mute} outline={!saved} />
      </Pressable>
    </View>
  );
}

function Problems({ items, data, update, c, s, header, showTopic, empty }) {
  const [level, setLevel] = useState(-1); const [pf, setPf] = useState(''); const [status, setStatus] = useState('');
  const list = items.filter(({ p }) => (level < 0 || p[3] === level) && (!pf || p[0] === pf) && (!status || (status === 'done') === !!data.done[key(p)]));
  return (
    <FlatList
      data={list} keyExtractor={(x) => key(x.p)} keyboardShouldPersistTaps="handled" initialNumToRender={12}
      ListHeaderComponent={<View>{header}
        <Chips c={c} s={s} value={level} onChange={setLevel} options={[[-1, 'All levels'], [0, 'Easy'], [1, 'Medium'], [2, 'Hard']]} />
        <Chips c={c} s={s} value={pf} onChange={setPf} options={[['', 'All platforms'], ...Object.entries(PLATFORMS).map(([id, v]) => [id, v.name])]} />
        <Chips c={c} s={s} value={status} onChange={setStatus} options={[['', 'Any status'], ['todo', 'To do'], ['done', 'Solved']]} />
      </View>}
      ListEmptyComponent={<Text style={s.empty}>{items.length ? 'No problems match these filters. Clear one to see more.' : empty}</Text>}
      renderItem={({ item }) => <Row item={item} data={data} update={update} c={c} s={s} showTopic={showTopic} />}
    />
  );
}

function Login({ onUser, c, s }) {
  const [error, setError] = useState(''); const [name, setName] = useState('');
  const google = async () => { setError(''); try { const u = await signInWithGoogle(); if (u) onUser(u); } catch (e) { setError(e.message); } };
  return (
    <ScrollView contentContainerStyle={s.login} keyboardShouldPersistTaps="handled">
      <Text style={s.brandBig}>Prep<Text style={{ color: c.accent }}>Kart</Text></Text>
      <Text style={s.loginLead}>{ALL.length.toLocaleString()} coding problems, sorted by topic.</Text>
      <View style={s.loginLogos}>{Object.keys(PLATFORMS).map((id) => <View key={id} style={s.logo}><Icon id={id} size={22} color={PLATFORMS[id].color} /></View>)}</View>
      <Pressable style={s.primary} onPress={google} accessibilityRole="button"><Icon id="G" size={18} color={c.onAccent} /><Text style={s.primaryText}>Continue with Google</Text></Pressable>
      <TextInput value={name} onChangeText={setName} placeholder="Or type your name" placeholderTextColor={c.headMute} style={s.loginInput} />
      <Pressable style={s.ghost} onPress={() => onUser({ id: 'guest', name: name.trim() || 'Guest' })} accessibilityRole="button"><Text style={s.ghostText}>Continue as guest</Text></Pressable>
      {error ? <Text style={s.loginError}>{error}</Text> : null}
    </ScrollView>
  );
}

function Main() {
  const scheme = useColorScheme(); const c = scheme === 'dark' ? dark : light; const s = useMemo(() => styles(c), [c]);
  const [ready, setReady] = useState(false); const [user, setUser] = useState(null); const [data, setData] = useState(EMPTY);
  const [tab, setTab] = useState('home'); const [topic, setTopic] = useState(null); const [query, setQuery] = useState('');
  const [syncing, setSyncing] = useState(''); const [errors, setErrors] = useState({}); const [sample, setSample] = useState(false);
  const owner = useRef(null);
  const load = async (u, mergeGuest = false) => {
    let d = EMPTY;
    try { const raw = await AsyncStorage.getItem(`prepkart:data:${u.id}`); if (raw) d = mergeUserData(EMPTY, JSON.parse(raw)); } catch (e) {}
    if (mergeGuest && u.id !== 'guest') {
      try {
        const guestRaw = await AsyncStorage.getItem('prepkart:data:guest');
        if (guestRaw) d = mergeUserData(JSON.parse(guestRaw), d);
      } catch (e) {}
    }
    if (u.id !== 'guest') {
      try {
        const remote = await loadCloudUserData(u.id);
        if (remote) d = mergeUserData(d, remote);
        await saveCloudUserData(u.id, d);
      } catch (e) {}
    }
    owner.current = u.id; setData(d); setUser(u);
  };
  useEffect(() => { (async () => { try { const raw = await AsyncStorage.getItem('prepkart:user'); if (raw) await load(JSON.parse(raw), false); } catch (e) {} setReady(true); })(); }, []);
  useEffect(() => {
    if (!owner.current) return;
    AsyncStorage.setItem(`prepkart:data:${owner.current}`, JSON.stringify(data)).catch(() => {});
    if (owner.current !== 'guest') {
      const t = setTimeout(() => { saveCloudUserData(owner.current, data).catch(() => {}); }, 800);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [data]);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (query) { setQuery(''); return true; }
      if (topic !== null) { setTopic(null); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [query, topic, tab]);

  const signIn = async (u) => { try { await AsyncStorage.setItem('prepkart:user', JSON.stringify(u)); } catch (e) {} await load(u, true); };
  const signOut = async () => { await signOutGoogle(); try { await AsyncStorage.removeItem('prepkart:user'); } catch (e) {} owner.current = null; setUser(null); setData(EMPTY); setErrors({}); setSample(false); setTab('home'); setTopic(null); setQuery(''); };
  const deleteAccount = async () => {
    const uid = owner.current;
    try {
      await deleteCloudAccountAndData(uid);
      if (uid) await AsyncStorage.removeItem(`prepkart:data:${uid}`);
      await AsyncStorage.removeItem('prepkart:data:guest');
      await signOut();
    } catch (e) {
      Alert.alert('Could not delete account', e.message || 'Please sign in again and retry.');
    }
  };

  const onSync = async (id) => {
    const who = owner.current; const handle = data.handles[id];
    if (!handle || !isAdapterEnabled(id, data.disabledAdapters)) return;
    setSyncing(id); setErrors((e) => ({ ...e, [id]: '' }));
    try {
      const result = await syncPlatform(id, handle, data.disabledAdapters);
      if (owner.current !== who) return;
      setData((d) => {
        if (d.handles[id] !== handle) return d;
        const done = { ...d.done };
        for (const x of result.solved) if (BY_KEY.has(x.key) && !done[x.key]) done[x.key] = x.at;
        const old = d.sync[id];
        const solvedDays = { ...(old ? old.solvedDays : {}), ...result.solvedDays };
        return { ...d, done, sync: { ...d.sync, [id]: { ...result, solved: [], solvedDays } } };
      });
    } catch (e) {
      setErrors((x) => ({ ...x, [id]: e.message === 'Network request failed' ? 'No connection. Try again.' : e.message }));
    } finally { setSyncing(''); }
  };

  const runAutoSync = (d, who) => {
    if (!who || Platform.OS === 'web') return;
    for (const id of Object.keys(PLATFORMS)) {
      const handle = d.handles?.[id];
      if (!handle || !isAdapterEnabled(id, d.disabledAdapters)) continue;
      if (!shouldAutoSync(d.sync?.[id])) continue;
      syncPlatform(id, handle, d.disabledAdapters).then((result) => {
        if (owner.current !== who) return;
        setData((cur) => {
          if (cur.handles[id] !== handle || !isAdapterEnabled(id, cur.disabledAdapters)) return cur;
          const done = { ...cur.done };
          for (const x of result.solved) if (BY_KEY.has(x.key) && !done[x.key]) done[x.key] = x.at;
          const old = cur.sync[id];
          const solvedDays = { ...(old ? old.solvedDays : {}), ...result.solvedDays };
          return { ...cur, done, sync: { ...cur.sync, [id]: { ...result, solved: [], solvedDays } } };
        });
      }).catch(() => {});
    }
  };

  useEffect(() => {
    if (!user) return undefined;
    runAutoSync(data, owner.current);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && owner.current) runAutoSync(data, owner.current);
    });
    return () => sub.remove();
  }, [user?.id]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: c.head }} />;
  if (!user) return <SafeAreaView style={{ flex: 1, backgroundColor: c.head }}><StatusBar style="light" /><Login onUser={signIn} c={c} s={s} /></SafeAreaView>;

  const solved = ALL.filter((x) => data.done[key(x.p)]);
  const due = solved.filter((x) => Date.now() - (data.rev[key(x.p)] || data.done[key(x.p)]) >= 7 * DAY);
  const count = (list) => list.filter((p) => data.done[key(p)]).length;
  const stats = summarize(sample ? { ...data, sync: sampleSync() } : data, BY_KEY, Object.keys(PLATFORMS));
  const streak = stats.current;
  // One question a day, the same all day: the first unsolved one from a start point set by the date.
  const seed = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / DAY);
  const daily = ALL.map((_, i) => ALL[(seed * 131 + i) % ALL.length]).find((x) => x.p[3] < 2 && (!data.done[key(x.p)] || stamp(data.done[key(x.p)]) === stamp(Date.now())));
  const q = query.trim().toLowerCase();
  const shared = { data, update: setData, c, s };

  let body;
  if (tab === 'home' && q) {
    body = <Problems {...shared} showTopic items={ALL.filter((x) => x.p[2].toLowerCase().includes(q))} empty="Nothing found. Try a shorter word." />;
  } else if (tab === 'home' && topic !== null) {
    const t = TOPICS[topic];
    body = <Problems key={topic} {...shared} items={t.p.map((p) => ({ p, topic: t.n }))} header={
      <View style={s.card}>
        <Pressable onPress={() => setTopic(null)} style={s.back} accessibilityRole="button"><Glyph name="back" size={18} color={c.link} /><Text style={s.link}>All topics</Text></Pressable>
        <Text style={s.h1}>{t.n}</Text><Text style={s.meta}>{count(t.p)} of {t.p.length} solved</Text><Bar value={count(t.p)} total={t.p.length} c={c} />
      </View>} />;
  } else if (tab === 'home') {
    body = (
      <FlatList key="grid" data={TOPICS} numColumns={2} keyExtractor={(t) => t.n} columnWrapperStyle={{ gap: 10, paddingHorizontal: 12 }} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}
        ListHeaderComponent={<View>
          <View style={s.card}><Text style={s.h1}>Hi {user.name.split(' ')[0]}</Text><Text style={s.meta}>{solved.length} of {ALL.length} solved  ·  {streak} day streak{stats.today ? '' : '  ·  solve 1 today'}</Text><Bar value={solved.length} total={ALL.length} c={c} /></View>
          {daily ? <View><Text style={[s.h2, { marginHorizontal: 12, marginTop: 12 }]}>Question of the day</Text><Row item={daily} {...shared} showTopic /></View> : null}
        </View>}
        renderItem={({ item, index }) => (
          <Pressable onPress={() => setTopic(index)} style={s.tile} accessibilityRole="button">
            <Text style={s.tileName}>{item.n}</Text><Text style={s.meta}>{count(item.p)}/{item.p.length} solved</Text><Bar value={count(item.p)} total={item.p.length} c={c} />
          </Pressable>)} />
    );
  } else if (tab === 'saved') {
    body = <Problems {...shared} showTopic items={ALL.filter((x) => data.saved[key(x.p)]).sort((a, b) => data.saved[key(b.p)] - data.saved[key(a.p)])}
      header={<View style={s.card}><Text style={s.h1}>Saved questions</Text><Text style={s.meta}>Tap the bookmark on any question to keep it here.</Text></View>} empty="You have not saved any questions yet." />;
  } else if (tab === 'progress') {
    body = (
      <ScrollView contentContainerStyle={{ paddingBottom: 16 }}>
        <View style={s.card}><Text style={s.h2}>Time to revise</Text>{due.length ? null : <Text style={s.meta}>Questions you solved 7 or more days ago appear here.</Text>}</View>
        {due.slice(0, 20).map((x) => <Row key={key(x.p)} {...shared} item={x} showTopic onRevise={() => setData((d) => ({ ...d, rev: { ...d.rev, [key(x.p)]: Date.now() }, days: { ...d.days, [stamp(Date.now())]: 1 } }))} />)}
        <View style={s.card}><Text style={s.h2}>Topic by topic</Text>{TOPICS.map((t, i) => (
          <Pressable key={t.n} onPress={() => { setTab('home'); setTopic(i); }} style={{ gap: 4, paddingVertical: 6 }}>
            <View style={s.between}><Text style={s.link}>{t.n}</Text><Text style={s.meta}>{count(t.p)}/{t.p.length}</Text></View><Bar value={count(t.p)} total={t.p.length} c={c} />
          </Pressable>))}</View>
      </ScrollView>
    );
  } else {
    body = <Profile user={user} data={data} setData={setData} stats={stats} topics={TOPICS} platforms={PLATFORMS} Icon={Icon} onSync={onSync} syncing={syncing} errors={errors} sample={sample} setSample={setSample} onSignOut={signOut} onDeleteAccount={deleteAccount} open={open} c={c} s={s} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.head }}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.brand}>Prep<Text style={{ color: c.accent }}>Kart</Text></Text>
        <View style={s.search}>
          <TextInput value={query} onChangeText={(v) => { setQuery(v); setTab('home'); }} placeholder="Search problems" placeholderTextColor={c.mute} style={s.searchInput} returnKeyType="search" />
          <View style={s.searchBtn}><Glyph name="search" size={20} color={c.onAccent} /></View>
        </View>
      </View>
      <View style={{ flex: 1, backgroundColor: c.bg }}>{body}</View>
      <View style={s.tabs}>
        {[['home', 'Topics', 'home'], ['saved', 'Saved', 'mark'], ['progress', 'Revise', 'chart'], ['profile', 'Profile', 'user']].map(([id, label, icon]) => (
          <Pressable key={id} onPress={() => { if (id === 'home' && tab === 'home') setTopic(null); setTab(id); setQuery(''); }} style={s.tab} accessibilityRole="tab" accessibilityState={{ selected: tab === id }}>
            <Glyph name={icon} color={tab === id ? c.accent : c.headMute} />
            <Text style={{ color: tab === id ? c.accent : c.headMute, fontSize: 11, fontWeight: '600' }}>{label}</Text>
          </Pressable>))}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}

const styles = (c) => StyleSheet.create({
  header: { backgroundColor: c.head, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12, gap: 8 },
  brand: { color: c.onHead, fontSize: 22, fontWeight: '800' },
  search: { flexDirection: 'row', borderRadius: 8, overflow: 'hidden', backgroundColor: c.card },
  searchInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, color: c.text, fontSize: 15, minWidth: 0 },
  searchBtn: { backgroundColor: c.accent, paddingHorizontal: 14, justifyContent: 'center' },
  tabs: { flexDirection: 'row', backgroundColor: c.head, paddingVertical: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  card: { backgroundColor: c.card, borderRadius: 10, padding: 14, margin: 12, marginBottom: 2, gap: 8 },
  h1: { color: c.text, fontSize: 21, fontWeight: '800' },
  h2: { color: c.text, fontSize: 16, fontWeight: '800' },
  meta: { color: c.mute, fontSize: 12.5 },
  link: { color: c.link, fontSize: 14, fontWeight: '600' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tile: { flex: 1, backgroundColor: c.card, borderRadius: 10, padding: 12, gap: 6, justifyContent: 'space-between', borderTopWidth: 3, borderTopColor: c.headSoft },
  tileName: { color: c.text, fontSize: 15, fontWeight: '700' },
  chips: { gap: 8, paddingHorizontal: 12, paddingTop: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { color: c.text, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, marginHorizontal: 12, marginTop: 8, padding: 12, borderRadius: 10 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: c.mute, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 38, height: 38, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DFE3E9', alignItems: 'center', justifyContent: 'center' },
  title: { color: c.text, fontSize: 14.5, fontWeight: '600' },
  small: { borderWidth: 1, borderColor: c.line, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  empty: { color: c.mute, textAlign: 'center', padding: 28 },
  statRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingTop: 12 },
  stat: { flex: 1, backgroundColor: c.card, borderRadius: 10, padding: 12 },
  statNum: { color: c.text, fontSize: 24, fontWeight: '800' },
  heat: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, maxWidth: 14 * 24 },
  cell: { width: 20, height: 20, borderRadius: 4, backgroundColor: c.line },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarBlank: { backgroundColor: c.headSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: '800' },
  handle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  huge: { color: c.text, fontSize: 44, fontWeight: '800' },
  platform: { gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { backgroundColor: c.bg, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  input: { flex: 1, minWidth: 0, borderWidth: 1, borderColor: c.line, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, color: c.text },
  login: { flexGrow: 1, justifyContent: 'center', padding: 28, gap: 14 },
  brandBig: { color: c.onHead, fontSize: 40, fontWeight: '800' },
  loginLead: { color: c.headMute, fontSize: 16 },
  loginLogos: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  primary: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, borderRadius: 8, padding: 14 },
  primaryText: { color: c.onAccent, fontWeight: '800', fontSize: 15 },
  loginInput: { borderWidth: 1, borderColor: c.headSoft, backgroundColor: c.headSoft, borderRadius: 8, padding: 12, color: c.onHead },
  ghost: { borderWidth: 1, borderColor: c.headMute, borderRadius: 8, padding: 13, alignItems: 'center' },
  ghostText: { color: c.onHead, fontWeight: '700' },
  loginError: { color: '#FFB4A8' },
});
