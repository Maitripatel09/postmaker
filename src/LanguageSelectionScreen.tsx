import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@react-native-vector-icons/ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from './AppNavigator';
import type { AppLanguage } from './Home/templates';
import { setStoredSelectedLanguages } from './Home/templateApi';
import { useTranslation } from './i18n/LanguageContext';
import { updateUser } from './api/auth';
import { tokenStorage } from './api/api';

type LanguageOption = {
  code: AppLanguage;
  name: string;
  nativeName: string;
};

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া' },
];

export default function LanguageSelectionScreen() {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { language, setLanguage } = useTranslation();
  const [selectedCodes, setSelectedCodes] = useState<AppLanguage[]>([
    language || 'en',
  ]);
  const [saving, setSaving] = useState(false);

  const toggleLanguage = (code: AppLanguage) => {
    setSelectedCodes(prev => {
      if (prev.includes(code)) {
        if (prev.length === 1) return prev;
        return prev.filter(item => item !== code);
      }
      return [...prev, code];
    });
  };

  const handleNext = async () => {
    if (saving || selectedCodes.length === 0) return;
    setSaving(true);
    try {
      const primary = selectedCodes[0];
      const selectedNames = selectedCodes.map(
        code => SUPPORTED_LANGUAGES.find(l => l.code === code)?.name || code,
      );
      await Promise.all([
        setLanguage(primary),
        setStoredSelectedLanguages(selectedNames),
      ]);
      const token = await tokenStorage.get();
      if (token) {
        updateUser({
          preferredLanguage: primary,
          preferredLanguages: selectedCodes,
        } as any).catch(() => {});
      }
    } finally {
      setSaving(false);
      navigation.reset({
        index: 0,
        routes: [{ name: 'Loading' }],
      });
    }
  };

  const topInset = Math.max(insets.top, StatusBar.currentHeight || 0);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <View style={[styles.header, { paddingTop: topInset + 12 }]}>
        <View style={styles.headerLeft}>
          <View style={styles.globeBadge}>
            <Icon name="globe-outline" size={22} color="#7C3AED" />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title} numberOfLines={1}>
              Select Languages
            </Text>
            <Text style={styles.subtitle}>
              {selectedCodes.length}{' '}
              {selectedCodes.length === 1 ? 'language' : 'languages'} selected
            </Text>
          </View>
        </View>

        <Pressable
          style={[
            styles.nextBtn,
            (saving || selectedCodes.length === 0) && styles.nextBtnDisabled,
          ]}
          onPress={handleNext}
          disabled={saving || selectedCodes.length === 0}
          accessibilityRole="button"
          accessibilityLabel="Next"
        >
          {saving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.nextText}>Next</Text>
              <Icon name="arrow-forward" size={16} color="#FFFFFF" />
            </>
          )}
        </Pressable>
      </View>

      <FlatList
        data={SUPPORTED_LANGUAGES}
        keyExtractor={item => item.code}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isSelected = selectedCodes.includes(item.code);
          return (
            <Pressable
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => toggleLanguage(item.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              <View style={styles.checkWrap}>
                {isSelected ? (
                  <Icon name="checkmark-circle" size={20} color="#7C3AED" />
                ) : (
                  <Icon name="ellipse-outline" size={20} color="#CBD5E1" />
                )}
              </View>
              <Text
                style={[
                  styles.nativeText,
                  isSelected && styles.nativeTextSelected,
                ]}
              >
                {item.nativeName}
              </Text>
              <Text
                style={[styles.engText, isSelected && styles.engTextSelected]}
              >
                {item.name}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  globeBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  nextBtnDisabled: {
    opacity: 0.6,
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  row: {
    gap: 12,
  },
  card: {
    flex: 1,
    minHeight: 96,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#F5F3FF',
  },
  checkWrap: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  nativeText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  nativeTextSelected: {
    color: '#5B21B6',
  },
  engText: {
    marginTop: 4,
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  engTextSelected: {
    color: '#7C3AED',
  },
});
