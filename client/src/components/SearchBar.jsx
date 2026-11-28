import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

const STORE_HOSTS = ['amazon.', 'flipkart.', 'snapdeal.', 'amzn.in', 'dl.flipkart.com'];

export function extractQueryFromText(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return { isProductUrl: false, query: '', rawUrl: null };

  const lower = trimmed.toLowerCase();
  const isUrl = lower.startsWith('http://') || lower.startsWith('https://');
  if (!isUrl || !STORE_HOSTS.some((host) => lower.includes(host))) {
    return { isProductUrl: false, query: trimmed, rawUrl: null };
  }

  try {
    const url = new URL(trimmed);
    const paramQuery = url.searchParams.get('q') || url.searchParams.get('k') || url.searchParams.get('keyword');
    if (paramQuery?.trim()) {
      return { isProductUrl: true, query: paramQuery.replace(/\+/g, ' ').trim(), rawUrl: trimmed };
    }

    const ignored = ['dp', 'gp', 'product', 'p', 's', 'itm'];
    const parts = url.pathname.split('/').filter((p) => p && !ignored.includes(p.toLowerCase()));
    const slug = parts.find((p) => p.includes('-') && p.length > 4) || parts[0] || '';
    const cleaned = decodeURIComponent(slug).replace(/[-_+]+/g, ' ').replace(/\s+/g, ' ').trim();
    return { isProductUrl: true, query: cleaned || trimmed, rawUrl: trimmed };
  } catch {
    return { isProductUrl: false, query: trimmed, rawUrl: null };
  }
}

export default function SearchBar({ value, onChangeText, onSubmit, onClear, onPasteSearch, isLoading }) {
  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      const { query } = extractQueryFromText(text);
      if (!query) return;
      if (onPasteSearch) onPasteSearch(query);
      else onChangeText(query);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputWrap}>
        <Ionicons name="search-outline" size={20} color="#64748b" />
        <TextInput
          style={styles.input}
          placeholder="Search products, brands or models..."
          placeholderTextColor="#64748b"
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          returnKeyType="search"
          editable={!isLoading}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {isLoading ? (
          <Ionicons name="sync-outline" size={18} color="#0f766e" />
        ) : value.length > 0 ? (
          <TouchableOpacity onPress={onClear}>
            <Ionicons name="close-circle" size={18} color="#64748b" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handlePaste}>
            <Ionicons name="clipboard-outline" size={18} color="#64748b" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#ffffff' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 12,
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 8
  },
  input: { flex: 1, fontSize: 15, color: '#0f172a' }
});
