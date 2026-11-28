import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Header from '../components/Header';
import {
  getAuthState,
  subscribeAuth,
  updateActiveProfile,
  lockProfile,
  promptLocalAuthentication
} from '../components/AuthGate';

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileScreen() {
  const router = useRouter();
  const [auth, setAuth] = useState(getAuthState);
  const { activeProfile, biometricCapability } = auth;

  useEffect(() => subscribeAuth(setAuth), []);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(activeProfile?.name || '');
  const [statusMessage, setStatusMessage] = useState(null);

  if (!activeProfile) return null;

  const handleSaveName = async () => {
    const clean = nameDraft.trim();
    if (!clean) return;
    await updateActiveProfile({ name: clean });
    setEditingName(false);
    setStatusMessage('Profile name updated.');
  };

  const handleToggleBiometric = async (nextValue) => {
    setStatusMessage(null);
    const result = await promptLocalAuthentication(
      nextValue ? 'Enable biometric lock' : 'Disable biometric lock',
      { requireHardware: nextValue && biometricCapability.supported }
    );
    if (!result.success) {
      setStatusMessage(result.error || 'Verification failed.');
      return;
    }
    await updateActiveProfile({ biometricEnabled: nextValue });
    setStatusMessage(nextValue ? 'Biometric lock enabled.' : 'Biometric lock disabled.');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        savedCount={activeProfile.savedDeals?.length || 0}
        biometricLockEnabled={activeProfile.biometricEnabled !== false}
        onOpenSaved={() => router.push('/saved')}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.pageTitle}>Your Profile</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={14} color="#0f766e" />
            <Text style={styles.backText}>Back to Search</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.profileRow}>
            <View style={[styles.avatar, { backgroundColor: activeProfile.avatarColor || '#0f766e' }]}>
              <Text style={styles.avatarText}>{getInitials(activeProfile.name)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              {editingName ? (
                <View style={styles.editRow}>
                  <TextInput style={styles.nameInput} value={nameDraft} onChangeText={setNameDraft} maxLength={60} autoFocus />
                  <TouchableOpacity style={styles.saveBtn} onPress={handleSaveName}>
                    <Text style={styles.saveBtnText}>Save</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.nameRow}>
                  <Text style={styles.nameText}>{activeProfile.name}</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setNameDraft(activeProfile.name);
                      setEditingName(true);
                    }}
                  >
                    <Ionicons name="create-outline" size={16} color="#0f766e" />
                  </TouchableOpacity>
                </View>
              )}
              <Text style={styles.idText}>ID: {activeProfile.profileId}</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{activeProfile.savedDeals?.length || 0}</Text>
              <Text style={styles.statLabel}>Saved Deals</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{activeProfile.recentSearches?.length || 0}</Text>
              <Text style={styles.statLabel}>Recent Searches</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>{biometricCapability.authLabel} Profile Lock</Text>
              <Text style={styles.settingSub}>Require local auth when logging in</Text>
            </View>
            <Switch
              value={activeProfile.biometricEnabled !== false}
              onValueChange={handleToggleBiometric}
              trackColor={{ false: '#e2e8f0', true: '#99f6e4' }}
              thumbColor={activeProfile.biometricEnabled !== false ? '#0f766e' : '#ffffff'}
            />
          </View>
        </View>

        {statusMessage && <Text style={styles.statusText}>{statusMessage}</Text>}

        <TouchableOpacity style={styles.signOutBtn} onPress={lockProfile}>
          <Ionicons name="log-out-outline" size={18} color="#ffffff" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, gap: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pageTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 },
  backText: { fontSize: 12, fontWeight: '600', color: '#0f766e' },
  card: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#e2e8f0', gap: 12 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameText: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameInput: { flex: 1, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, fontSize: 15 },
  saveBtn: { backgroundColor: '#0f766e', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  saveBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  idText: { fontSize: 11, color: '#64748b', marginTop: 2 },
  statsRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12 },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '700', color: '#0f766e' },
  statLabel: { fontSize: 12, color: '#64748b' },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingTitle: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  settingSub: { fontSize: 12, color: '#64748b' },
  statusText: { fontSize: 13, color: '#0f766e', fontWeight: '600', textAlign: 'center' },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#dc2626', paddingVertical: 12, borderRadius: 8 },
  signOutText: { color: '#ffffff', fontSize: 14, fontWeight: '700' }
});
