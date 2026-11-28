import React from 'react';
import { View, StyleSheet } from 'react-native';

export default function SkeletonLoader({ count = 4 }) {
  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.image} />
          <View style={styles.content}>
            <View style={[styles.line, { width: '30%' }]} />
            <View style={[styles.line, { width: '85%' }]} />
            <View style={[styles.line, { width: '45%', height: 16 }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 12 },
  card: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 10, padding: 12, backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderWidth: 1, borderRadius: 12, gap: 12 },
  image: { width: 72, height: 72, backgroundColor: '#f1f5f9', borderRadius: 8 },
  content: { flex: 1, justifyContent: 'center', gap: 8 },
  line: { height: 12, backgroundColor: '#f1f5f9', borderRadius: 4 }
});
