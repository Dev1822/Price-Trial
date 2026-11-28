import React from 'react';
import { View, StyleSheet } from 'react-native';

export default function SkeletonLoader({ count = 4 }) {
  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.imageSkeleton} />
          <View style={styles.contentSkeleton}>
            <View style={styles.lineSm} />
            <View style={styles.lineLg} />
            <View style={styles.lineMd} />
            <View style={styles.priceLine} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12
  },
  card: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 12,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 12,
    gap: 12
  },
  imageSkeleton: {
    width: 72,
    height: 72,
    backgroundColor: '#f1f5f9',
    borderRadius: 8
  },
  contentSkeleton: {
    flex: 1,
    justifyContent: 'center',
    gap: 6
  },
  lineSm: {
    width: '30%',
    height: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 4
  },
  lineLg: {
    width: '85%',
    height: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 4
  },
  lineMd: {
    width: '60%',
    height: 12,
    backgroundColor: '#f1f5f9',
    borderRadius: 4
  },
  priceLine: {
    width: '40%',
    height: 16,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    marginTop: 2
  }
});
