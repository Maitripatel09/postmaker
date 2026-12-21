import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBusinesses } from '../api/business';

const CURRENT_USER_KEY = '@digitalpost_current_user_id';

export async function verifyBusinessAccount(navigation: any): Promise<boolean> {
  try {
    const uid = await AsyncStorage.getItem(CURRENT_USER_KEY);
    if (uid) {
      const list = await getBusinesses(uid);
      if (Array.isArray(list) && list.length > 0) {
        return true;
      }
    }
  } catch {
    // Fall through to prompt
  }

  Alert.alert(
    'Business Account Required',
    'Create your Business Account to use templates.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Create Business Account',
        onPress: () => {
          try {
            navigation.navigate('Profile', { openBusinessForm: true });
          } catch {
            // Ignore if Profile route is not in current navigator
          }
        },
      },
    ],
  );
  return false;
}
