
// import React from 'react';
// import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
// import Icon from '@react-native-vector-icons/ionicons';

// import DashboardScreen from './Home/DashboardScreen';
// import CustomPostScreen from './CustomPost/CustomPostScreen';
// import ProfileScreen from './Profile/ProfileScreen';

// export type BottomTabParamList = {
//   Home: undefined;
//   CustomPost: undefined;
//   Profile: undefined;
// };

// type TabIconProps = {
//   routeName: keyof BottomTabParamList;
//   color: string;
//   focused: boolean;
// };

// // Keep this component outside BottomTabNavigator
// function TabBarIcon({ routeName, color, focused }: TabIconProps) {
//   let iconName:
//     | 'home'
//     | 'home-outline'
//     | 'create'
//     | 'create-outline'
//     | 'person-circle'
//     | 'person-circle-outline';

//   switch (routeName) {
//     case 'Home':
//       iconName = focused ? 'home' : 'home-outline';
//       break;

//     case 'CustomPost':
//       iconName = focused ? 'create' : 'create-outline';
//       break;

//     case 'Profile':
//       iconName = focused
//         ? 'person-circle'
//         : 'person-circle-outline';
//       break;
//   }

//   return <Icon name={iconName} size={27} color={color} />;
// }

// const Tab = createBottomTabNavigator<BottomTabParamList>();

// export default function BottomTabNavigator() {
//   return (
//     <Tab.Navigator
//       initialRouteName="Home"
//       screenOptions={({ route }) => ({
//         headerShown: false,

//         tabBarActiveTintColor: '#7C3AED',
//         tabBarInactiveTintColor: '#64748B',

//         tabBarStyle: {
//           height: 72,
//           paddingTop: 7,
//           paddingBottom: 6,
//           backgroundColor: '#FFFFFF',
//           borderTopWidth: 1,
//           borderTopColor: '#E5E7EB',
//           elevation: 8,
//         },

//         tabBarLabelStyle: {
//           fontSize: 11,
//           fontWeight: '600',
//           marginTop: 2,
//         },

//         tabBarIcon: ({ color, focused }) => (
//           <TabBarIcon
//             routeName={route.name}
//             color={color}
//             focused={focused}
//           />
//         ),
//       })}
//     >
//       <Tab.Screen
//         name="Home"
//         component={DashboardScreen}
//         options={{ tabBarLabel: 'Home' }}
//       />

//       <Tab.Screen
//         name="CustomPost"
//         component={CustomPostScreen}
//         options={{ tabBarLabel: 'Custom Post' }}
//       />

//       <Tab.Screen
//         name="Profile"
//         component={ProfileScreen}
//         options={{ tabBarLabel: 'Profile' }}
//       />


//     </Tab.Navigator>
//   );
// }




import React, { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@react-native-vector-icons/ionicons';
import { setupNotificationListeners } from './utils/notifications';

import DashboardScreen from './Home/DashboardScreen';
import CustomPostScreen from './CustomPost/CustomPostScreen';
import SavePostScreen from './SavePost/SavePostScreen';
import ProfileScreen from './Profile/ProfileScreen';

export type BottomTabParamList = {
  Home: undefined;
  CustomPost: undefined;
  SavePost: undefined;
  Profile: undefined;
};

type IconName = React.ComponentProps<typeof Icon>['name'];

const TAB_ICONS: Record<
  keyof BottomTabParamList,
  { focused: IconName; unfocused: IconName }
> = {
  Home: { focused: 'home', unfocused: 'home-outline' },
  CustomPost: { focused: 'create', unfocused: 'create-outline' },
  SavePost: { focused: 'images', unfocused: 'images-outline' },
  Profile: { focused: 'person-circle', unfocused: 'person-circle-outline' },
};

const Tab = createBottomTabNavigator<BottomTabParamList>();

export default function BottomTabNavigator() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  useEffect(() => {
    const cleanup = setupNotificationListeners();
    return cleanup;
  }, []);

  // Screen size mujab responsive values
  const isSmall = width < 360;   // chhota phone
  const isTablet = width >= 600; // tablet

  const iconSize = isTablet ? 28 : isSmall ? 20 : 24;
  const labelSize = isTablet ? 13 : isSmall ? 10 : 11;
  const contentHeight = isTablet ? 68 : 58;

  // Bottom safe area (gesture ya 3-button nav) umeri ne height banavo
  const tabBarHeight = contentHeight + insets.bottom;

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        headerShown: false,

        tabBarActiveTintColor: '#7C3AED',
        tabBarInactiveTintColor: '#64748B',

        // Font size phone ni setting thi vadhe to pan label cut na thay
        tabBarAllowFontScaling: false,

        tabBarStyle: {
          height: tabBarHeight,
          paddingTop: 6,
          paddingBottom: insets.bottom,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#EDE9FE',
          shadowColor: '#7C3AED',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 12,
        },

        tabBarItemStyle: {
          justifyContent: 'center',
        },

        tabBarLabelStyle: {
          fontSize: labelSize,
          fontWeight: '600',
          marginTop: 2,
        },

        // React Navigation's tabBarIcon API is a render callback.
        // eslint-disable-next-line react/no-unstable-nested-components
        tabBarIcon: ({ color, focused }) => {
          const icons = TAB_ICONS[route.name as keyof BottomTabParamList];
          return React.createElement(Icon, {
            name: focused ? icons.focused : icons.unfocused,
            size: iconSize,
            color,
          });
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{ tabBarLabel: 'Home' }}
      />

      <Tab.Screen
        name="CustomPost"
        component={CustomPostScreen}
        options={{ tabBarLabel: 'Custom Post' }}
      />

      <Tab.Screen
        name="SavePost"
        component={SavePostScreen}
        options={{ tabBarLabel: 'Save Post' }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}
