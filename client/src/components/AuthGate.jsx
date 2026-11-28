import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';

const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const AVATAR_COLORS = ['#0f766e', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669'];

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json.data;
}

export async function promptLocalAuthentication(
  promptMessage = 'Authenticate to access your profile',
  { requireHardware = false } = {}
) {
  if (Platform.OS === 'web') {
    return requireHardware
      ? { success: false, error: 'Biometric authentication is not available on web.' }
      : { success: true, skipped: true };
  }

  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      return requireHardware
        ? { success: false, error: 'Biometric authentication is not set up on this device.' }
        : { success: true, skipped: true };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use Passcode',
      cancelLabel: 'Cancel'
    });
    return result.success
      ? { success: true }
      : { success: false, error: 'Authentication failed or cancelled.' };
  } catch {
    return { success: false, error: 'Unable to verify biometrics on this device.' };
  }
}

let authState = {
  isReady: false,
  isAuthenticated: false,
  activeProfile: null,
  biometricCapability: { supported: false, authLabel: 'Biometrics' },
  authError: null
};

let listeners = [];

function setAuthState(updates) {
  authState = { ...authState, ...updates };
  listeners.forEach((fn) => fn(authState));
}

export function getAuthState() {
  return authState;
}

export function subscribeAuth(listener) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((fn) => fn !== listener);
  };
}

const getDealKey = (item) => item?.id || item?.link || `${item?.platform || ''}-${item?.title || ''}`;

export async function initAuth() {
  if (authState.isReady) return;
  let supported = false;
  if (Platform.OS !== 'web') {
    try {
      supported = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
    } catch {
      supported = false;
    }
  }
  setAuthState({
    biometricCapability: { supported, authLabel: 'Biometrics' },
    isReady: true
  });
}

export async function login({ name, password }) {
  const cleanName = (name || '').trim();
  if (!cleanName || !password) {
    setAuthState({ authError: 'Please enter your display name and password.' });
    return false;
  }
  setAuthState({ authError: null });

  try {
    const profile = await apiRequest('/api/profiles/login', {
      method: 'POST',
      body: JSON.stringify({ name: cleanName, password })
    });

    if (profile.biometricEnabled !== false) {
      const auth = await promptLocalAuthentication(`Log in as ${profile.name}`);
      if (!auth.success) {
        setAuthState({ authError: auth.error });
        return false;
      }
    }

    setAuthState({ activeProfile: profile, isAuthenticated: true });
    return true;
  } catch (err) {
    setAuthState({ authError: err?.message || 'Unable to log in.' });
    return false;
  }
}

export async function signup({ name, password, avatarColor = '#0f766e', biometricEnabled = true }) {
  const cleanName = (name || '').trim();
  if (!cleanName) {
    setAuthState({ authError: 'Please enter your display name.' });
    return null;
  }
  if (!password || password.length < 4) {
    setAuthState({ authError: 'Password must be at least 4 characters.' });
    return null;
  }
  setAuthState({ authError: null });

  if (biometricEnabled) {
    const auth = await promptLocalAuthentication(`Verify biometrics for ${cleanName}`);
    if (!auth.success) {
      setAuthState({ authError: auth.error });
      return null;
    }
  }

  try {
    const created = await apiRequest('/api/profiles/signup', {
      method: 'POST',
      body: JSON.stringify({ name: cleanName, password, avatarColor, biometricEnabled: Boolean(biometricEnabled) })
    });
    setAuthState({ activeProfile: created, isAuthenticated: true });
    return created;
  } catch (err) {
    setAuthState({ authError: err?.message || 'Unable to create account.' });
    return null;
  }
}

export function signOut() {
  setAuthState({ isAuthenticated: false, activeProfile: null, authError: null });
}

export const lockProfile = signOut;

export async function updateActiveProfile(updates) {
  const profile = authState.activeProfile;
  if (!profile) return null;

  const next = { ...profile, ...updates };
  setAuthState({ activeProfile: next });

  try {
    const synced = await apiRequest(`/api/profiles/${encodeURIComponent(profile.profileId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    setAuthState({ activeProfile: synced });
    return synced;
  } catch {
    return next;
  }
}

export async function toggleSavedDeal(deal) {
  const profile = authState.activeProfile;
  if (!profile || !deal) return;

  const key = getDealKey(deal);
  const current = profile.savedDeals || [];
  const exists = current.some((d) => getDealKey(d) === key);
  const nextDeals = exists
    ? current.filter((d) => getDealKey(d) !== key)
    : [{ ...deal, savedAt: new Date().toISOString() }, ...current];

  setAuthState({ activeProfile: { ...profile, savedDeals: nextDeals } });

  try {
    const serverDeals = await apiRequest(
      `/api/profiles/${encodeURIComponent(profile.profileId)}/saved-deals/toggle`,
      { method: 'POST', body: JSON.stringify({ deal }) }
    );
    setAuthState({ activeProfile: { ...authState.activeProfile, savedDeals: serverDeals } });
  } catch {
    // Keep optimistic state if offline
  }
}

export async function recordRecentSearch(query) {
  const profile = authState.activeProfile;
  const clean = (query || '').trim();
  if (!profile || !clean) return;

  const current = profile.recentSearches || [];
  const nextSearches = [clean, ...current.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
  setAuthState({ activeProfile: { ...profile, recentSearches: nextSearches } });

  try {
    const serverSearches = await apiRequest(
      `/api/profiles/${encodeURIComponent(profile.profileId)}/recent-searches`,
      { method: 'POST', body: JSON.stringify({ query: clean }) }
    );
    setAuthState({ activeProfile: { ...authState.activeProfile, recentSearches: serverSearches } });
  } catch {
    // Keep optimistic state if offline
  }
}

export async function clearProfileRecentSearches() {
  const profile = authState.activeProfile;
  if (!profile) return;

  setAuthState({ activeProfile: { ...profile, recentSearches: [] } });
  try {
    await apiRequest(`/api/profiles/${encodeURIComponent(profile.profileId)}/recent-searches`, {
      method: 'DELETE'
    });
  } catch {
    // Keep optimistic state if offline
  }
}

export default function AuthGate() {
  const [auth, setAuth] = useState(getAuthState);
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedColor, setSelectedColor] = useState(AVATAR_COLORS[0]);
  const [biometricEnabled, setBiometricEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => subscribeAuth(setAuth), []);

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ name, password });
      } else {
        await signup({ name, password, avatarColor: selectedColor, biometricEnabled });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Ionicons name="finger-print-outline" size={36} color="#0f766e" />
          <Text style={styles.brand}>
            Price<Text style={styles.accent}>Trail</Text>
          </Text>
          <Text style={styles.subtitle}>
            {mode === 'login' ? 'Log in to your profile' : 'Create a new profile'}
          </Text>
        </View>

        <View style={styles.tabs}>
          {['login', 'signup'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, mode === tab && styles.tabActive]}
              onPress={() => {
                setAuthState({ authError: null });
                setPassword('');
                setMode(tab);
              }}
            >
              <Text style={[styles.tabText, mode === tab && styles.tabTextActive]}>
                {tab === 'login' ? 'Log In' : 'Sign Up'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {auth.authError && <Text style={styles.errorText}>{auth.authError}</Text>}

        <View style={styles.card}>
          <Text style={styles.label}>Display Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Alex"
            placeholderTextColor="#94a3b8"
            value={name}
            onChangeText={setName}
            maxLength={60}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              placeholder={mode === 'signup' ? 'At least 4 characters' : 'Enter password'}
              placeholderTextColor="#94a3b8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)} style={styles.eyeBtn}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#64748b" />
            </TouchableOpacity>
          </View>

          {mode === 'signup' && (
            <>
              <Text style={styles.label}>Profile Color</Text>
              <View style={styles.colorRow}>
                {AVATAR_COLORS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[styles.swatch, { backgroundColor: color }, selectedColor === color && styles.swatchActive]}
                    onPress={() => setSelectedColor(color)}
                  >
                    {selectedColor === color && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Require Biometrics</Text>
                <Switch
                  value={biometricEnabled}
                  onValueChange={setBiometricEnabled}
                  trackColor={{ false: '#e2e8f0', true: '#99f6e4' }}
                  thumbColor={biometricEnabled ? '#0f766e' : '#ffffff'}
                />
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.disabled]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.submitText}>
              {submitting ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Sign Up'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 20, paddingTop: 48 },
  header: { alignItems: 'center', marginBottom: 24, gap: 6 },
  brand: { fontSize: 28, fontWeight: '700', color: '#0f172a' },
  accent: { color: '#0f766e' },
  subtitle: { fontSize: 13, color: '#64748b' },
  tabs: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 10, padding: 4, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: '#ffffff' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  tabTextActive: { color: '#0f766e' },
  errorText: {
    color: '#b91c1c',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    marginBottom: 12
  },
  card: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#e2e8f0', gap: 10 },
  label: { fontSize: 12, fontWeight: '600', color: '#334155' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
    backgroundColor: '#f8fafc'
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    backgroundColor: '#f8fafc'
  },
  passwordInput: { flex: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#0f172a' },
  eyeBtn: { paddingHorizontal: 12 },
  colorRow: { flexDirection: 'row', gap: 10, marginVertical: 4 },
  swatch: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  swatchActive: { borderWidth: 2, borderColor: '#0f172a' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  switchLabel: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  submitBtn: { backgroundColor: '#0f766e', borderRadius: 8, paddingVertical: 13, alignItems: 'center', marginTop: 6 },
  disabled: { opacity: 0.6 },
  submitText: { color: '#ffffff', fontSize: 15, fontWeight: '700' }
});
