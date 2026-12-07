import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Image,
  Animated,
  StatusBar,
  useWindowDimensions,
  Easing,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from './AppNavigator';
import API from './api/api';
import { fetchTemplates } from './api/templates';
import { getSubscriptionStatus } from './utils/subscription';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestAllAppPermissions } from './utils/permissions';
import { registerDeviceForNotifications } from './utils/notifications';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Loading'>;

// This file is in src/, so the path is relative to src/
const LOGO = require('./Image/iiqt.png');

export default function LoadingScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { width } = useWindowDimensions();

  // Animated values (stable across renders because they come from useRef)
  const entryOpacity = useRef(new Animated.Value(0)).current;
  const logoPulse = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(1)).current;
  const rippleOpacity = useRef(new Animated.Value(0.6)).current;

  // Holds the pending navigation timer so it can be cleared on unmount
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const goToDashboard = useCallback(
    (delay: number) => {
      if (navigationTimer.current) {
        clearTimeout(navigationTimer.current);
      }
      navigationTimer.current = setTimeout(() => {
        navigation.replace('Dashboard');
      }, delay);
    },
    [navigation],
  );

  // Clear any pending navigation when the screen unmounts
  useEffect(() => {
    return () => {
      if (navigationTimer.current) {
        clearTimeout(navigationTimer.current);
      }
    };
  }, []);

  const loadAppData = useCallback(async () => {
    const startTime = Date.now();
    try {
      // 1. Request all required application permissions after login
      // (Camera, Image Media, Video Media, Audio Media, and Storage Save)
      await requestAllAppPermissions();

      // Register device for daily festival push notifications
      registerDeviceForNotifications().catch(e =>
        console.warn('[LoadingScreen] Notification registration background error:', e),
      );

      // 2. Fetch user profile
      const userPromise = API.get('/auth/user')
        .then(res => {
          if (res.data?.user) {
            AsyncStorage.setItem(
              '@digitalpost_user_data',
              JSON.stringify(res.data.user),
            );
          }
          return res.data;
        })
        .catch(err => {
          console.warn('[LoadingScreen] User profile load error:', err.message);
          return null;
        });

      // 3. Fetch templates
      const templatesPromise = fetchTemplates({ limit: 20 })
        .then(res => {
          if (res?.templates?.length) {
            AsyncStorage.setItem(
              '@digitalpost_cached_templates',
              JSON.stringify(res.templates),
            );
          }
          return res;
        })
        .catch(err => {
          console.warn('[LoadingScreen] Templates load error:', err.message);
          return null;
        });

      // 4. Fetch subscription status
      const subscriptionPromise = getSubscriptionStatus().catch(err => {
        console.warn(
          '[LoadingScreen] Subscription status load error:',
          err.message,
        );
        return null;
      });

      await Promise.allSettled([
        userPromise,
        templatesPromise,
        subscriptionPromise,
      ]);

      const elapsed = Date.now() - startTime;
      const minDisplayTime = 1600;
      goToDashboard(Math.max(0, minDisplayTime - elapsed));
    } catch (err: any) {
      console.warn(
        '[LoadingScreen] Non-critical load error, proceeding to Dashboard:',
        err,
      );
      goToDashboard(1000);
    }
  }, [goToDashboard]);

  // Start the entry fade and the looping animations.
  // Includes every animated value used inside, which satisfies react-hooks/exhaustive-deps.
  useEffect(() => {
    Animated.timing(entryOpacity, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    // Smooth breathing pulse on the logo
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(logoPulse, {
          toValue: 1.07,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(logoPulse, {
          toValue: 0.96,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    // Expanding soft pulse ring behind the logo
    const rippleLoop = Animated.loop(
      Animated.parallel([
        Animated.timing(rippleScale, {
          toValue: 1.48,
          duration: 1700,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(rippleOpacity, {
          toValue: 0,
          duration: 1700,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );

    pulseLoop.start();
    rippleLoop.start();

    return () => {
      pulseLoop.stop();
      rippleLoop.stop();
    };
  }, [entryOpacity, logoPulse, rippleScale, rippleOpacity]);

  // Load app data once when the screen mounts
  useEffect(() => {
    loadAppData();
  }, [loadAppData]);

  const cardSize = Math.min(width * 0.44, 172);
  // The PNG has transparent padding, so a larger image fills the badge better
  const logoSize = cardSize * 0.95;
  const rippleSize = cardSize * 1.15;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Blurred ambient background */}
      <Image
        source={LOGO}
        blurRadius={75}
        style={styles.blurredBackdrop}
        resizeMode="cover"
      />
      <View style={styles.frostedOverlay} />

      {/* Centered Logo + Concentric Pulse */}
      <Animated.View
        style={[
          styles.centerStage,
          {
            width: cardSize * 1.6,
            height: cardSize * 1.6,
            opacity: entryOpacity,
          },
        ]}
      >
        {/* Expanding soft pulse wave */}
        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: rippleSize,
              height: rippleSize,
              borderRadius: rippleSize / 2,
              opacity: rippleOpacity,
              transform: [{ scale: rippleScale }],
            },
          ]}
        />

        {/* Crisp white circular badge for high-contrast logo */}
        <Animated.View
          style={[
            styles.logoCard,
            {
              width: cardSize,
              height: cardSize,
              borderRadius: cardSize / 2,
              transform: [{ scale: logoPulse }],
            },
          ]}
        >
          <Image
            source={LOGO}
            style={{ width: logoSize, height: logoSize }}
            resizeMode="contain"
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blurredBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.6,
    transform: [{ scale: 1.3 }],
  },
  frostedOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(247, 245, 255, 0.3)',
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    backgroundColor: 'rgba(124, 58, 237, 0.18)',
    borderWidth: 2,
    borderColor: 'rgba(124, 58, 237, 0.6)',
  },
  logoCard: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.14)',
  },
});