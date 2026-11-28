import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Header({
  savedCount = 0,
  biometricLockEnabled = false,
  onOpenSaved = null,
  profile = null,
  onOpenProfile = null
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.brandName}>
        Price<Text style={styles.accent}>Trail</Text>
      </Text>

      <View style={styles.actions}>
        {onOpenSaved && (
          <TouchableOpacity style={styles.pillBtn} onPress={onOpenSaved}>
            <Ionicons
              name={biometricLockEnabled ? 'lock-closed-outline' : 'bookmark-outline'}
              size={15}
              color="#0f766e"
            />
            <Text style={styles.pillText}>Saved</Text>
            {savedCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{savedCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {onOpenProfile && profile && (
          <TouchableOpacity style={styles.pillBtn} onPress={onOpenProfile}>
            <View style={[styles.avatarDot, { backgroundColor: profile.avatarColor || '#0f766e' }]}>
              <Text style={styles.avatarText}>{getInitials(profile.name)}</Text>
            </View>
            <Text style={styles.pillText} numberOfLines={1}>{profile.name.split(' ')[0]}</Text>
          </TouchableOpacity>
        )}
      </View>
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
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0'
  },
  brandName: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  accent: { color: '#0f766e' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 999
  },
  pillText: { fontSize: 12, fontWeight: '600', color: '#0f172a', maxWidth: 80 },
  badge: { backgroundColor: '#0f766e', borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#ffffff' },
  avatarDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 9, fontWeight: '700', color: '#ffffff' }
});
