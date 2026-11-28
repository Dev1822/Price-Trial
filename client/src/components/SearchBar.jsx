import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { extractQueryFromText } from '../utils/dealActions';

export default function SearchBar({ value, onChangeText, onSubmit, onClear, onPasteSearch, isLoading }) {
  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      const { query } = extractQueryFromText(text);
      if (!query) return;
      if (onPasteSearch) {
        onPasteSearch(query);
      } else {
        onChangeText(query);
      }
    } catch {
      // Ignore clipboard read errors
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputWrapper}>
        <Ionicons
          name="search-outline"
          size={20}
          color="#64748b"
          style={styles.searchIcon}
        />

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
          clearButtonMode="never"
        />

        {isLoading ? (
          <View style={styles.loadingWrapper}>
            <Ionicons name="sync-outline" size={18} color="#0f766e" />
          </View>
        ) : value.length > 0 ? (
          <TouchableOpacity
            onPress={onClear}
            style={styles.actionButton}
            activeOpacity={1}
            accessibilityLabel="Clear search text"
            accessibilityRole="button"
          >
            <Ionicons name="close-circle" size={18} color="#64748b" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handlePaste}
            style={styles.actionButton}
            activeOpacity={1}
            accessibilityLabel="Paste product link or query from clipboard"
            accessibilityRole="button"
          >
            <Ionicons name="clipboard-outline" size={18} color="#64748b" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff'
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    paddingHorizontal: 12,
    backgroundColor: '#f1f5f9',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 8
  },
  searchIcon: {
    marginRight: 8
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontSize: 15,
    color: '#0f172a'
  },
  loadingWrapper: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6
  },
  actionButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10
  }
});
