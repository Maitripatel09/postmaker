/* eslint-disable react-native/no-inline-styles */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from './HomeScreen';
import SignInScreen from './SignInScreen';
import SignupScreen from './SignupScreen';
import ForgotPasswordScreen from './ForgotPasswordScreen';
import OtpVerificationScreen from './OtpVerificationScreen';
import ResetPasswordScreen from './ResetPasswordScreen';
import BottomTabNavigator from './BottomTabNavigator';
import LoadingScreen from './LoadingScreen';
import LanguageSelectionScreen from './LanguageSelectionScreen';
import NotificationsModal from './Home/NotificationsModal';

import { tokenStorage } from './api/api';

export type RootStackParamList = {
  Home: undefined;
  SignIn: undefined;
  SignUp: undefined;
  ForgotPassword: { email?: string };
  OtpVerification: { email: string };
  ResetPassword: { email: string };
  LanguageSelection: undefined;
  Loading: undefined;
  Dashboard: undefined;
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const [initialRoute, setInitialRoute] =
    useState<keyof RootStackParamList | null>(null);

  useEffect(() => {
    const checkLogin = async () => {
      try {
        const token = await tokenStorage.get();
        setInitialRoute(token ? 'Loading' : 'Home');
      } catch {
        setInitialRoute('Home');
      }
    };
    checkLogin();
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="SignIn" component={SignInScreen} />
        <Stack.Screen name="SignUp" component={SignupScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="OtpVerification" component={OtpVerificationScreen} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        <Stack.Screen
          name="LanguageSelection"
          component={LanguageSelectionScreen}
        />
        <Stack.Screen name="Loading" component={LoadingScreen} />
        <Stack.Screen name="Dashboard" component={BottomTabNavigator} />
        <Stack.Screen name="Notifications" component={NotificationsModal} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
