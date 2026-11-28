import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor="#f8fafc" />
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
      </Stack>
    </SafeAreaProvider>
  );
}
