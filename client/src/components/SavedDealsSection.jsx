import React, { useState, useEffect, useCallback } from 'react';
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
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [biometricSupported, setBiometricSupported] = useState(true);

  const checkSupport = useCallback(async () => {
    if (Platform.OS === 'web') {
      setBiometricSupported(false);
      return false;
    }
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supported = hasHardware && isEnrolled;
      setBiometricSupported(supported);
      return supported;
    } catch {
      setBiometricSupported(false);
      return false;
    }
  }, []);

  const authenticate = useCallback(async () => {
    setAuthError(null);
    const supported = await checkSupport();
    if (!supported) {
      setIsUnlocked(true);
      return true;
    }

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Saved Deals',
        fallbackLabel: 'Use Passcode',
        cancelLabel: 'Cancel'
      });

      if (result.success) {
        setIsUnlocked(true);
        return true;
      }
      setAuthError('Authentication was cancelled or failed.');
      return false;
    } catch {
      setAuthError('Unable to verify biometrics on this device.');
      return false;
    }
  }, [checkSupport]);

  useEffect(() => {
    checkSupport();
    if (biometricLockEnabled) {
      authenticate();
    } else {
      setIsUnlocked(true);
    }
  }, [biometricLockEnabled, authenticate, checkSupport]);

  const handleLockSwitch = async (nextValue) => {
    setAuthError(null);
    const supported = await checkSupport();
    if (!supported) {
      setAuthError('Biometric authentication is not set up on this device.');
      return;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: nextValue ? 'Enable Biometric Lock' : 'Disable Biometric Lock',
      fallbackLabel: 'Use Passcode'
    });

    if (result.success) {
      onToggleBiometricLock(nextValue);
    } else {
      setAuthError('Biometric verification required to change lock setting.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.title}>
          Saved Deals ({savedDeals.length})
        </Text>
        <TouchableOpacity onPress={onClose} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={14} color="#0f766e" />
          <Text style={styles.backText}>Back to Search</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.lockBar}>
        <View style={styles.lockInfo}>
          <Ionicons
            name={biometricLockEnabled ? 'lock-closed' : 'lock-open-outline'}
            size={16}
            color={biometricLockEnabled ? '#0f766e' : '#64748b'}
          />
          <Text style={styles.lockTitle}>
            {biometricSupported ? 'Biometric Lock' : 'Biometric Lock (Unavailable)'}
          </Text>
        </View>
        <Switch
          value={biometricLockEnabled}
          onValueChange={handleLockSwitch}
          trackColor={{ false: '#e2e8f0', true: '#99f6e4' }}
          thumbColor={biometricLockEnabled ? '#0f766e' : '#ffffff'}
        />
      </View>

      {authError && <Text style={styles.authError}>{authError}</Text>}

      {biometricLockEnabled && !isUnlocked ? (
        <View style={styles.centerBox}>
          <Ionicons name="finger-print-outline" size={32} color="#0f766e" />
          <Text style={styles.emptyTitle}>Saved Deals Locked</Text>
          <TouchableOpacity style={styles.unlockBtn} onPress={authenticate}>
            <Text style={styles.unlockText}>Unlock Now</Text>
          </TouchableOpacity>
        </View>
      ) : savedDeals.length === 0 ? (
        <View style={styles.centerBox}>
          <Ionicons name="bookmark-outline" size={32} color="#64748b" />
          <Text style={styles.emptyTitle}>No Saved Deals Yet</Text>
          <Text style={styles.emptyDesc}>
            Tap Save on any offer card to bookmark deals here.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {savedDeals.map((deal, idx) => (
            <OfferCard
              key={deal.id || deal.link || `saved-${idx}`}
              item={deal}
              isSaved={true}
              onToggleSave={onToggleSave}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a'
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  backText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0f766e'
  },
  lockBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  lockInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  lockTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a'
  },
  authError: {
    marginHorizontal: 16,
    marginTop: 10,
    fontSize: 12,
    color: '#b45309',
    fontWeight: '500'
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
    gap: 8
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a'
  },
  emptyDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center'
  },
  unlockBtn: {
    marginTop: 6,
    backgroundColor: '#0f766e',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6
  },
  unlockText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600'
  },
  list: {
    paddingVertical: 12
  }
});
