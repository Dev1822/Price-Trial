import React, { useState, useCallback } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import Header from '../components/Header';
import SavedDealsSection from '../components/SavedDealsSection';
import { loadSavedDealsState, saveDealsState } from '../utils/savedDealsStorage';

export default function SavedDealsScreen() {
  const router = useRouter();
  const [savedDeals, setSavedDeals] = useState([]);
  const [biometricLockEnabled, setBiometricLockEnabled] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadSavedDealsState().then((state) => {
        if (!active) return;
        setSavedDeals(state.deals);
        setBiometricLockEnabled(state.biometricLockEnabled);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const getDealKey = (item) => item?.id || item?.link || `${item?.platform}-${item?.title}`;

  const handleToggleSave = (item) => {
    if (!item) return;
    const key = getDealKey(item);
    const existingIndex = savedDeals.findIndex((d) => getDealKey(d) === key);

    const nextDeals =
      existingIndex >= 0
        ? savedDeals.filter((_, idx) => idx !== existingIndex)
        : [{ ...item, savedAt: new Date().toISOString() }, ...savedDeals];

    setSavedDeals(nextDeals);
    saveDealsState({ deals: nextDeals, biometricLockEnabled });
  };

  const handleToggleBiometricLock = (nextValue) => {
    setBiometricLockEnabled(nextValue);
    saveDealsState({ deals: savedDeals, biometricLockEnabled: nextValue });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header savedCount={savedDeals.length} biometricLockEnabled={biometricLockEnabled} />
      <ScrollView style={styles.scrollView}>
        <SavedDealsSection
          onClose={() => router.back()}
          savedDeals={savedDeals}
          onToggleSave={handleToggleSave}
          biometricLockEnabled={biometricLockEnabled}
          onToggleBiometricLock={handleToggleBiometricLock}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc'
  },
  scrollView: {
    flex: 1
  }
});
