import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import OfferCard from './OfferCard';

export default function SavedDealsSection({
  onClose,
  savedDeals = [],
  onToggleSave,
  biometricLockEnabled,
  onToggleBiometricLock
}) {
  const [isUnlocked, setIsUnlocked] = useState(!biometricLockEnabled);
  const [authError, setAuthError] = useState(null);
  const [biometricSupported, setBiometricSupported] = useState(false);

  const authenticate = async (promptMessage = 'Unlock Saved Deals') => {
    setAuthError(null);
    if (Platform.OS === 'web') {
      setBiometricSupported(false);
      setIsUnlocked(true);
      return true;
    }

    try {
      const supported = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
      setBiometricSupported(supported);
      if (!supported) {
        setIsUnlocked(true);
        return true;
      }

      const result = await LocalAuthentication.authenticateAsync({ promptMessage, fallbackLabel: 'Use Passcode' });
      if (result.success) {
        setIsUnlocked(true);
        return true;
      }
      setAuthError('Authentication failed or cancelled.');
      return false;
    } catch {
      setAuthError('Unable to verify biometrics.');
      return false;
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      if (biometricLockEnabled) {
        authenticate('Unlock Saved Deals');
      } else {
        setIsUnlocked(true);
      }
    });
  }, [biometricLockEnabled]);

  const handleLockSwitch = async (nextValue) => {
    const ok = await authenticate(nextValue ? 'Enable Biometric Lock' : 'Disable Biometric Lock');
    if (ok && biometricSupported) {
      onToggleBiometricLock(nextValue);
    } else if (!biometricSupported) {
      setAuthError('Biometric authentication is not set up on this device.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.title}>Saved Deals ({savedDeals.length})</Text>
        <TouchableOpacity onPress={onClose} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={14} color="#0f766e" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.lockBar}>
        <Text style={styles.lockTitle}>
          {biometricSupported ? 'Biometric Lock' : 'Biometric Lock (Unavailable)'}
        </Text>
        <Switch
          value={biometricLockEnabled}
          onValueChange={handleLockSwitch}
          trackColor={{ false: '#e2e8f0', true: '#99f6e4' }}
          thumbColor={biometricLockEnabled ? '#0f766e' : '#ffffff'}
        />
      </View>

      {authError && <Text style={styles.errorText}>{authError}</Text>}

      {biometricLockEnabled && !isUnlocked ? (
        <View style={styles.centerBox}>
          <Ionicons name="finger-print-outline" size={32} color="#0f766e" />
          <Text style={styles.emptyTitle}>Saved Deals Locked</Text>
          <TouchableOpacity style={styles.unlockBtn} onPress={() => authenticate('Unlock Saved Deals')}>
            <Text style={styles.unlockText}>Unlock Now</Text>
          </TouchableOpacity>
        </View>
      ) : savedDeals.length === 0 ? (
        <View style={styles.centerBox}>
          <Ionicons name="bookmark-outline" size={32} color="#64748b" />
          <Text style={styles.emptyTitle}>No Saved Deals Yet</Text>
          <Text style={styles.emptyDesc}>Tap Save on any offer card to bookmark it here.</Text>
        </View>
      ) : (
        savedDeals.map((deal, idx) => (
          <OfferCard
            key={deal.id || deal.link || `saved-${idx}`}
            item={deal}
            isSaved
            onToggleSave={onToggleSave}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingVertical: 12 },
  headerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 10 },
  title: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 6 },
  backText: { fontSize: 12, fontWeight: '600', color: '#0f766e' },
  lockBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginBottom: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10 },
  lockTitle: { fontSize: 13, fontWeight: '600', color: '#0f172a' },
  errorText: { color: '#b91c1c', fontSize: 12, paddingHorizontal: 16, marginBottom: 8 },
  centerBox: { alignItems: 'center', padding: 36, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  emptyDesc: { fontSize: 13, color: '#64748b', textAlign: 'center' },
  unlockBtn: { marginTop: 6, backgroundColor: '#0f766e', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  unlockText: { color: '#ffffff', fontSize: 13, fontWeight: '700' }
});
