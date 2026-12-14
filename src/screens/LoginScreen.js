import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { signInWithGoogle } from '../auth';
import { ALL, PLATFORMS } from '../constants';
import { Icon } from '../components/Icons';

export default function LoginScreen({ onUser, c, s }) {
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const google = async () => {
    setError('');
    setBusy(true);
    try {
      const u = await signInWithGoogle();
      if (u) await onUser(u);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.login} keyboardShouldPersistTaps="handled">
      <Text style={s.brandBig}>Prep<Text style={{ color: c.accent }}>Kart</Text></Text>
      <Text style={s.loginLead}>{ALL.length.toLocaleString()} coding problems, sorted by topic.</Text>
      <View style={s.loginLogos}>
        {Object.keys(PLATFORMS).map((id) => (
          <View key={id} style={s.logo}><Icon id={id} size={22} color={PLATFORMS[id].color} /></View>
        ))}
      </View>
      <Pressable style={[s.primary, busy && { opacity: 0.6 }]} disabled={busy} onPress={google} accessibilityRole="button" accessibilityLabel="Continue with Google">
        <Icon id="G" size={18} color={c.onAccent} />
        <Text style={s.primaryText}>{busy ? 'Signing in...' : 'Continue with Google'}</Text>
      </Pressable>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Or type your name"
        placeholderTextColor={c.headMute}
        style={s.loginInput}
        accessibilityLabel="Guest name"
      />
      <Pressable style={s.ghost} onPress={() => onUser({ id: 'guest', name: name.trim() || 'Guest' })} accessibilityRole="button" accessibilityLabel="Continue as guest">
        <Text style={s.ghostText}>Continue as guest</Text>
      </Pressable>
      {error ? <Text style={s.loginError}>{error}</Text> : null}
    </ScrollView>
  );
}
