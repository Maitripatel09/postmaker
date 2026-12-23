
import React, { useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
  ScrollView,
  useWindowDimensions,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';

import Icon from '@react-native-vector-icons/ionicons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { RootStackParamList } from './AppNavigator';
import { signInWithGoogle, authenticateWithBackend } from './utils/googleAuth';

/* =====================================================
   NAVIGATION TYPE
===================================================== */

type NavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Home'
>;

/* =====================================================
   HOME SCREEN
===================================================== */

const HomeScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const { width, height } = useWindowDimensions();

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const authResult = await signInWithGoogle();
      if (!authResult) {
        setIsGoogleLoading(false);
        return;
      }

      const backendRes = await authenticateWithBackend(authResult);
      if (backendRes?.token) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Loading' }],
        });
      }
    } catch (error: any) {
      console.warn('[HomeScreen] Google Sign-In Error:', error);
      const isDevError =
        String(error?.message || error).includes('DEVELOPER_ERROR') ||
        error?.code === '10' ||
        error?.code === 10;

      if (isDevError && __DEV__) {
        Alert.alert(
          'Firebase Setup Required (DEVELOPER_ERROR)',
          'Google Play Services requires your local debug SHA-1 fingerprint in the Firebase Console.\n\nSHA-1:\n5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25\n\nWould you like to test the Google Sign-In flow now with a simulated Google account?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Test Demo Google Login',
              onPress: async () => {
                try {
                  setIsGoogleLoading(true);
                  const demoRes = await authenticateWithBackend({
                    idToken: `dev_mock_${Date.now()}`,
                    user: {
                      id: `google_user_${Date.now()}`,
                      name: 'Google User (Test)',
                      email: 'google.tester@digitalpost.app',
                      photo: null,
                    },
                  });
                  if (demoRes?.token) {
                    navigation.reset({
                      index: 0,
                      routes: [{ name: 'Loading' }],
                    });
                  }
                } catch (e: any) {
                  Alert.alert('Login Error', e.message);
                } finally {
                  setIsGoogleLoading(false);
                }
              },
            },
          ],
        );
      } else {
        Alert.alert(
          'Google Sign-In',
          error?.message || 'Failed to sign in with Google. Please try again.',
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Responsive device detection
  const isSmallDevice = height < 700;
  const isTablet = width >= 600;

  // Responsive dimensions
  const horizontalPadding = isTablet ? 50 : 25;

  const titleSize = Math.min(
    Math.max(width * 0.125, 40),
    isTablet ? 65 : 52,
  );

  // Responsive styles
  const responsiveContentStyle = isTablet
    ? styles.tabletContent
    : styles.mobileContent;

  const responsiveTitleStyle = {
    fontSize: titleSize,
    lineHeight: titleSize * 1.10,
  };

  return (
    <SafeAreaView style={styles.container}>

      {/* STATUS BAR */}
      <StatusBar barStyle="dark-content" />

      {/* BACKGROUND CIRCLES */}
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />
      <View style={styles.circleThree} />

      {/* SCROLLVIEW */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}>

        {/* MAIN CONTENT */}
        <View
          style={[
            styles.content,
            responsiveContentStyle,
            isSmallDevice
              ? styles.smallContent
              : styles.normalContent,
          ]}>

          {/* BRAND LOGO */}
          <Image
            source={require('./Image/iiqt.png')}
            style={styles.brandLogo}
            resizeMode="contain"
          />

          {/* WELCOME BADGE */}
          <View style={styles.badge}>

            <View style={styles.badgeDot} />

            <Text
              style={styles.badgeText}
              numberOfLines={1}
              adjustsFontSizeToFit>
              WELCOME TO IIQT DIGITAL CONTENT
            </Text>

          </View>

          {/* TITLE */}
          <Text
            style={[
              styles.title,
              responsiveTitleStyle,
            ]}>
            Create.{'\n'}
            Connect.{'\n'}
            <Text style={styles.highlight}>
              Share.
            </Text>
          </Text>

          {/* DESCRIPTION */}
          <Text style={styles.description}>
            A simple and powerful platform to
            manage your digital content and
            connect with your audience.
          </Text>

          {/* BUTTONS */}
          <View style={styles.buttonContainer}>

            {/* GET STARTED */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.primaryButton}
              onPress={() => navigation.navigate('SignUp')}>

              <Text style={styles.primaryButtonText}>
                Get Started
              </Text>

              <Text style={styles.arrow}>
                →
              </Text>

            </TouchableOpacity>

            {/* OR DIVIDER */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* CONTINUE WITH GOOGLE */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.googleButton,
                isGoogleLoading && styles.buttonDisabled,
              ]}
              disabled={isGoogleLoading}
              onPress={handleGoogleSignIn}>
              {isGoogleLoading ? (
                <ActivityIndicator size="small" color="#4285F4" />
              ) : (
                <>
                  <Icon
                    name="logo-google"
                    size={19}
                    color="#EA4335"
                    style={styles.googleIcon}
                  />
                  <Text style={styles.googleButtonText}>
                    Continue with Google
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* SIGN IN */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.secondaryButton}
              onPress={() => navigation.navigate('SignIn')}>

              <Text style={styles.secondaryButtonText}>
                Already have an account?
              </Text>

              <Text style={styles.signInText}>
                Sign In
              </Text>

            </TouchableOpacity>

          </View>

        </View>

      </ScrollView>

    </SafeAreaView>
  );
};

export default HomeScreen;

/* =====================================================
   RESPONSIVE STYLES
===================================================== */

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    minHeight: '100%',
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
    paddingVertical: 30,
  },

  mobileContent: {
    maxWidth: 450,
  },

  tabletContent: {
    maxWidth: 550,
  },

  smallContent: {
    paddingVertical: 20,
  },

  normalContent: {
    paddingVertical: 30,
  },

  /* BACKGROUND CIRCLES */

  circleOne: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: '#8B5CF6',
    opacity: 0.1,
    top: -120,
    right: -100,
  },

  circleTwo: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#2563EB',
    opacity: 0.07,
    bottom: 80,
    left: -100,
  },

  circleThree: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#8B5CF6',
    opacity: 0.08,
    top: 250,
    right: -40,
  },

  /* WELCOME BADGE */

  brandLogo: {
    width: 96,
    height: 96,
    marginBottom: 16,
  },

  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3EEFF',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#E4D9FB',
    marginBottom: 25,
    maxWidth: '100%',
  },

  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#7C3AED',
    marginRight: 8,
  },

  badgeText: {
    color: '#6D28D9',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    flexShrink: 1,
  },

  /* TITLE */

  title: {
    color: '#111827',
    fontWeight: '800',
    letterSpacing: -1.5,
  },

  highlight: {
    color: '#7C3AED',
  },

  /* DESCRIPTION */

  description: {
    color: '#6B7280',
    fontSize: 16,
    lineHeight: 25,
    marginTop: 22,
    maxWidth: 340,
  },

  /* BUTTONS */

  buttonContainer: {
    marginTop: 38,
    width: '100%',
  },

  primaryButton: {
    height: 60,
    borderRadius: 18,
    backgroundColor: '#7C3AED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 6,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },

  arrow: {
    color: '#FFFFFF',
    fontSize: 25,
    marginLeft: 15,
    marginTop: -2,
  },

  secondaryButton: {
    marginTop: 18,
    minHeight: 55,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },

  secondaryButtonText: {
    color: '#6B7280',
    fontSize: 14,
  },

  signInText: {
    color: '#7C3AED',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 5,
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  googleButton: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    paddingHorizontal: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  googleIcon: {
    marginRight: 10,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: 0.2,
  },
  buttonDisabled: {
    opacity: 0.6,
  },

});
