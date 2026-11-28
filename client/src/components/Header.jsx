import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function Header({ savedCount = 0, biometricLockEnabled = false, onOpenSaved = null }) {
  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Text style={styles.brandName}>
          Price<Text style={styles.accentText}>Trail</Text>
        </Text>
        <Text style={styles.tagline}>
          Compare Amazon · Flipkart · Snapdeal
        </Text>
      </View>

      {onOpenSaved && (
        <TouchableOpacity
          style={styles.savedBtn}
          onPress={onOpenSaved}
          activeOpacity={1}
          accessibilityLabel="Open Saved Deals"
          accessibilityRole="button"
        >
          <Ionicons
            name={biometricLockEnabled ? 'lock-closed-outline' : 'bookmark-outline'}
            size={15}
            color="#0f766e"
          />
          <Text style={styles.savedBtnText}>Saved</Text>
          {savedCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{savedCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0'
  },
  left: {
    justifyContent: 'center'
  },
  brandName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.3
  },
  accentText: {
    color: '#0f766e'
  },
  tagline: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '400',
    color: '#64748b'
  },
  savedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 999,
    minHeight: 34
  },
  savedBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0f172a'
  },
  badge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f766e',
    borderRadius: 999
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff'
  }
});
