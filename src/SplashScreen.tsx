// import React, { useCallback, useEffect, useRef } from 'react';
// import {
//   Animated,
//   Easing,
//   Image,
//   StatusBar,
//   StyleSheet,
  
//   View,
// } from 'react-native';

// import { tokenStorage } from './api/api'; // 👈 path adjust karo

// type Props = {
//   onFinish: (route: 'Dashboard' | 'Home') => void;
// };

// // 🎨 Logo na colors sathe match
// const COLORS = {
//   red: '#E31E24',
//   blue: '#1E3A8A',
//   lightBlue: '#3B5BDB',
//   bg: '#FFFFFF',
// };

// const SplashScreen = ({ onFinish }: Props) => {
//   // 🖼️ Logo
//   const logoFade = useRef(new Animated.Value(0)).current;
//   const zoomAnim = useRef(new Animated.Value(1)).current;

//   // 📝 Text animations
//   const textFade = useRef(new Animated.Value(0)).current;
//   const textSlide = useRef(new Animated.Value(30)).current; // 30px niche thi aavse
//   const dividerWidth = useRef(new Animated.Value(0)).current;
//   const letterSpace = useRef(new Animated.Value(0)).current;

//   const stableOnFinish = useCallback(onFinish, [onFinish]);

//   useEffect(() => {
//     // 🖼️ Logo fade-in
//     Animated.timing(logoFade, {
//       toValue: 1,
//       duration: 800,
//       useNativeDriver: true,
//     }).start();

//     // 🔍 Logo zoom breathing
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(zoomAnim, {
//           toValue: 1.12,
//           duration: 1200,
//           easing: Easing.inOut(Easing.ease),
//           useNativeDriver: true,
//         }),
//         Animated.timing(zoomAnim, {
//           toValue: 1,
//           duration: 1200,
//           easing: Easing.inOut(Easing.ease),
//           useNativeDriver: true,
//         }),
//       ]),
//     ).start();

//     // 📝 Text animation after 600ms
//     const textTimer = setTimeout(() => {
//       // Divider line expand
//       Animated.timing(dividerWidth, {
//         toValue: 1,
//         duration: 600,
//         easing: Easing.out(Easing.ease),
//         useNativeDriver: false, // width animation
//       }).start();

//       // Text slide up + fade in
//       Animated.parallel([
//         Animated.timing(textFade, {
//           toValue: 1,
//           duration: 800,
//           useNativeDriver: true,
//         }),
//         Animated.timing(textSlide, {
//           toValue: 0,
//           duration: 800,
//           easing: Easing.out(Easing.back(1.5)),
//           useNativeDriver: true,
//         }),
//         Animated.timing(letterSpace, {
//           toValue: 1,
//           duration: 1000,
//           easing: Easing.out(Easing.ease),
//           useNativeDriver: false, // letterSpacing animation
//         }),
//       ]).start();
//     }, 600);

//     // ⏱️ 5 sec pachi navigate
//     const timer = setTimeout(async () => {
//       let route: 'Dashboard' | 'Home' = 'Home';
//       try {
//         const token = await tokenStorage.get();
//         route = token ? 'Dashboard' : 'Home';
//       } catch {
//         route = 'Home';
//       }
//       stableOnFinish(route);
//     }, 5000);

//     return () => {
//       clearTimeout(timer);
//       clearTimeout(textTimer);
//     };
//   }, [logoFade, zoomAnim, textFade, textSlide, dividerWidth, letterSpace, stableOnFinish]);

//   // Letter spacing interpolate (2 → 8)
//   const dynamicLetterSpacing = letterSpace.interpolate({
//     inputRange: [0, 1],
//     outputRange: [2, 8],
//   });

//   // Divider width interpolate (0 → 100%)
//   const dynamicWidth = dividerWidth.interpolate({
//     inputRange: [0, 1],
//     outputRange: ['0%', '100%'],
//   });

//   return (
//     <View style={styles.container}>
//       <StatusBar barStyle="dark-content" />

//       {/* 🖼️ Logo */}
//       <Animated.View
//         style={[
//           styles.logoWrapper,
//           {
//             opacity: logoFade,
//             transform: [{ scale: zoomAnim }],
//           },
//         ]}
//       >
//       </Animated.View>

//       {/* 📝 Divider Line (Red + Blue) */}
//       <Animated.View style={[styles.dividerContainer, { width: dynamicWidth }]}>
//         <View style={styles.dividerRed} />
//         <View style={styles.dividerDot} />
//         <View style={styles.dividerBlue} />
//       </Animated.View>

//       {/* 📝 Digital Content Text */}
//       <Animated.View
//         style={{
//           opacity: textFade,
//           transform: [{ translateY: textSlide }],
//         }}
//       >
//         <Animated.Text
//           style={[
//             styles.tagline,
//             { letterSpacing: dynamicLetterSpacing },
//           ]}
//         >
//           Digital Content
//         </Animated.Text>
//       </Animated.View>
//     </View>
//   );
// };

// export default SplashScreen;

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: COLORS.bg,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   logoWrapper: {
//     width: 200,
//     height: 200,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   logo: {
//     width: 180,
//     height: 180,
//   },

//   // 📝 Divider line
//   dividerContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginTop: 25,
//     maxWidth: 220,
//   },
//   dividerRed: {
//     flex: 1,
//     height: 2,
//     backgroundColor: COLORS.red,
//     borderRadius: 1,
//   },
//   dividerBlue: {
//     flex: 1,
//     height: 2,
//     backgroundColor: COLORS.blue,
//     borderRadius: 1,
//   },
//   dividerDot: {
//     width: 8,
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: COLORS.blue,
//     marginHorizontal: 8,
//   },

//   // 📝 Digital Content text
//   tagline: {
//     marginTop: 18,
//     fontSize: 22,              // 👈 motu size
//     color: COLORS.blue,
//     fontWeight: '800',          // 👈 bold
//     fontStyle: 'italic',        // 👈 italic (stylish)
//     // fontFamily: 'Poppins-Bold', // 👈 optional (jo custom font hoy to)
//     textAlign: 'center',
//   },
// });