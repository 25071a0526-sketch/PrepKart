import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, BackHandler, Platform, Pressable, Text, TextInput, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { light, dark } from './src/theme';
import { signOutGoogle } from './src/auth';
import { isAdapterEnabled, shouldAutoSync, syncPlatform } from './src/sync';
import { summarize } from './src/stats';
import { sampleSync } from './src/sample';
import { EMPTY_DATA, mergeUserData } from './src/merge';
import { deleteCloudAccountAndData, loadCloudUserData, saveCloudUserData } from './src/cloud';
import { syncDailyReminder } from './src/notifications';
import { BY_KEY, key, PLATFORMS } from './src/constants';
import { createStyles } from './src/styles';
import { CrashBoundary, installGlobalErrorHandler } from './src/crash';
import { Glyph } from './src/components/Icons';
import { ListsModal, NoteModal } from './src/components/Modals';
import LoginScreen from './src/screens/LoginScreen';
import TopicsScreen from './src/screens/TopicsScreen';
import SavedScreen from './src/screens/SavedScreen';
import ReviseScreen from './src/screens/ReviseScreen';
import ProfileScreen from './src/screens/ProfileScreen';

installGlobalErrorHandler();

function Main() {
  const scheme = useColorScheme();
  const c = scheme === 'dark' ? dark : light;
  const s = useMemo(() => createStyles(c), [c]);

  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [data, setData] = useState(EMPTY_DATA);
  const [tab, setTab] = useState('home');
  const [topic, setTopic] = useState(null);
  const [query, setQuery] = useState('');
  const [syncing, setSyncing] = useState('');
  const [errors, setErrors] = useState({});
  const [sample, setSample] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [noteItem, setNoteItem] = useState(null);
  const [listsItem, setListsItem] = useState(null);
  const owner = useRef(null);

  const load = async (u, mergeGuest = false) => {
    let d = EMPTY_DATA;
    try {
      const raw = await AsyncStorage.getItem(`prepkart:data:${u.id}`);
      if (raw) d = mergeUserData(EMPTY_DATA, JSON.parse(raw));
    } catch (e) {}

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
        setCloudError('');
      } catch (e) {
        setCloudError('Offline mode — changes are saved on this device.');
      }
    }

    owner.current = u.id;
    setData(d);
    setUser(u);
  };

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('prepkart:user');
        if (raw) await load(JSON.parse(raw), false);
      } catch (e) {}
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!owner.current) return undefined;
    AsyncStorage.setItem(`prepkart:data:${owner.current}`, JSON.stringify(data)).catch(() => {});
    if (owner.current !== 'guest') {
      const t = setTimeout(() => {
        saveCloudUserData(owner.current, data)
          .then(() => setCloudError(''))
          .catch(() => setCloudError('Offline mode — changes are saved on this device.'));
      }, 800);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [data]);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (noteItem) { setNoteItem(null); return true; }
      if (listsItem) { setListsItem(null); return true; }
      if (query) { setQuery(''); return true; }
      if (topic !== null) { setTopic(null); return true; }
      if (tab !== 'home') { setTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [noteItem, listsItem, query, topic, tab]);

  const signIn = async (u) => {
    try { await AsyncStorage.setItem('prepkart:user', JSON.stringify(u)); } catch (e) {}
    await load(u, true);
  };

  const signOut = async () => {
    await signOutGoogle();
    try { await AsyncStorage.removeItem('prepkart:user'); } catch (e) {}
    owner.current = null;
    setUser(null);
    setData(EMPTY_DATA);
    setErrors({});
    setSample(false);
    setCloudError('');
    setTab('home');
    setTopic(null);
    setQuery('');
  };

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
    const who = owner.current;
    const handle = data.handles[id];
    if (!handle || !isAdapterEnabled(id, data.disabledAdapters)) return;
    setSyncing(id);
    setErrors((e) => ({ ...e, [id]: '' }));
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
    } finally {
      setSyncing('');
    }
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

  const stats = summarize(sample ? { ...data, sync: sampleSync() } : data, BY_KEY, Object.keys(PLATFORMS));

  useEffect(() => {
    if (!user) return;
    syncDailyReminder(data.reminder, stats.today);
  }, [user?.id, data.reminder, stats.today]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: c.head, justifyContent: 'center', alignItems: 'center', gap: 10 }}>
        <ActivityIndicator color={c.accent} size="large" />
        <Text style={{ color: c.onHead, fontWeight: '700' }}>Loading PrepKart...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.head }}>
        <StatusBar style="light" />
        <LoginScreen onUser={signIn} c={c} s={s} />
      </SafeAreaView>
    );
  }

  const saveNote = (k, text) => {
    setData((d) => {
      const notes = { ...(d.notes || {}) };
      if (text) notes[k] = text; else delete notes[k];
      return { ...d, notes };
    });
  };

  const toggleListItem = (listId, k) => {
    setData((d) => {
      const list = d.lists?.[listId];
      if (!list) return d;
      const items = new Set(list.items || []);
      if (items.has(k)) items.delete(k); else items.add(k);
      return { ...d, lists: { ...d.lists, [listId]: { ...list, items: [...items] } } };
    });
  };

  const createList = (name, k) => {
    const id = `list_${Date.now()}`;
    setData((d) => ({
      ...d,
      lists: { ...(d.lists || {}), [id]: { id, name, items: k ? [k] : [] } },
    }));
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.head }}>
      <StatusBar style="light" />
      <View style={s.header}>
        <Text style={s.brand}>Prep<Text style={{ color: c.accent }}>Kart</Text></Text>
        <View style={s.search}>
          <TextInput
            value={query}
            onChangeText={(v) => { setQuery(v); setTab('home'); }}
            placeholder="Search problems"
            placeholderTextColor={c.mute}
            style={s.searchInput}
            returnKeyType="search"
            accessibilityLabel="Search problems"
          />
          <View style={s.searchBtn}><Glyph name="search" size={20} color={c.onAccent} /></View>
        </View>
      </View>

      {cloudError ? (
        <View style={s.banner}>
          <Text style={s.bannerText}>{cloudError}</Text>
        </View>
      ) : null}

      <View style={{ flex: 1, backgroundColor: c.bg }}>
        {tab === 'home' ? (
          <TopicsScreen
            user={user}
            data={data}
            update={setData}
            stats={stats}
            topic={topic}
            setTopic={setTopic}
            query={query}
            onOpenNote={setNoteItem}
            onOpenLists={setListsItem}
            c={c}
            s={s}
          />
        ) : tab === 'saved' ? (
          <SavedScreen
            data={data}
            update={setData}
            onOpenNote={setNoteItem}
            onOpenLists={setListsItem}
            c={c}
            s={s}
          />
        ) : tab === 'progress' ? (
          <ReviseScreen
            data={data}
            update={setData}
            onSelectTopic={(i) => { setTab('home'); setTopic(i); }}
            onOpenNote={setNoteItem}
            onOpenLists={setListsItem}
            c={c}
            s={s}
          />
        ) : (
          <ProfileScreen
            user={user}
            data={data}
            setData={setData}
            stats={stats}
            onSync={onSync}
            syncing={syncing}
            errors={errors}
            sample={sample}
            setSample={setSample}
            onSignOut={signOut}
            onDeleteAccount={deleteAccount}
            c={c}
            s={s}
          />
        )}
      </View>

      <View style={s.tabs}>
        {[['home', 'Topics', 'home'], ['saved', 'Saved', 'mark'], ['progress', 'Revise', 'chart'], ['profile', 'Profile', 'user']].map(([id, label, icon]) => (
          <Pressable
            key={id}
            onPress={() => { if (id === 'home' && tab === 'home') setTopic(null); setTab(id); setQuery(''); }}
            style={s.tab}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: tab === id }}
          >
            <Glyph name={icon} color={tab === id ? c.accent : c.headMute} />
            <Text style={{ color: tab === id ? c.accent : c.headMute, fontSize: 11, fontWeight: '600' }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <NoteModal
        item={noteItem}
        note={noteItem ? data.notes?.[key(noteItem.p)] : ''}
        onSave={saveNote}
        onClose={() => setNoteItem(null)}
        c={c}
        s={s}
      />

      <ListsModal
        item={listsItem}
        lists={data.lists}
        onToggleItem={toggleListItem}
        onCreateList={createList}
        onClose={() => setListsItem(null)}
        c={c}
        s={s}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <CrashBoundary>
        <Main />
      </CrashBoundary>
    </SafeAreaProvider>
  );
}
