import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Header from '../components/Header';
import SavedDealsSection from '../components/SavedDealsSection';
import { getAuthState, subscribeAuth, toggleSavedDeal, updateActiveProfile } from '../components/AuthGate';

export default function SavedDealsScreen() {
  const router = useRouter();
  const [auth, setAuth] = useState(getAuthState);

  useEffect(() => subscribeAuth(setAuth), []);

  const { activeProfile } = auth;
  const savedDeals = activeProfile?.savedDeals || [];
  const biometricLockEnabled = activeProfile?.biometricEnabled !== false;

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header
        savedCount={savedDeals.length}
        biometricLockEnabled={biometricLockEnabled}
        profile={activeProfile}
        onOpenProfile={() => router.push('/profile')}
      />
      <ScrollView style={styles.scrollView}>
        <SavedDealsSection
          onClose={() => router.back()}
          savedDeals={savedDeals}
          onToggleSave={toggleSavedDeal}
          biometricLockEnabled={biometricLockEnabled}
          onToggleBiometricLock={(nextValue) => updateActiveProfile({ biometricEnabled: nextValue })}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  scrollView: { flex: 1 }
});
