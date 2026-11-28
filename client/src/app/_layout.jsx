import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AuthGate, { getAuthState, subscribeAuth, initAuth } from '../components/AuthGate';

function RootNavigator() {
  const [auth, setAuth] = useState(getAuthState);

  useEffect(() => {
    const unsubscribe = subscribeAuth(setAuth);
    initAuth();
    return unsubscribe;
  }, []);

  if (!auth.isReady) {
    return (
      <View style={styles.loadingWrap}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (!auth.isAuthenticated) {
    return <AuthGate />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'none',
        contentStyle: { backgroundColor: '#f8fafc' }
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="saved" />
      <Stack.Screen name="deal" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor="#f8fafc" />
      <RootNavigator />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc'
  },
  loadingText: {
    fontSize: 15,
    color: '#0f766e',
    fontWeight: '600'
  }
});
