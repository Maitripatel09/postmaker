import AsyncStorage from '@react-native-async-storage/async-storage';

export type User = {
  name: string;
  email: string;
  password: string;
};

const USERS_KEY = '@designsetu_users';

/* =====================================================
   GET ALL USERS
===================================================== */

export const getUsers = async (): Promise<User[]> => {
  try {
    const data = await AsyncStorage.getItem(USERS_KEY);

    if (!data) {
      return [];
    }

    const users: User[] = JSON.parse(data);

    return users;
  } catch (error) {
    console.log('Get users error:', error);
    return [];
  }
};


/* =====================================================
   SAVE USER
===================================================== */

export const saveUser = async (
  user: User,
): Promise<boolean> => {
  try {
    const users = await getUsers();

    const existingUser = users.find(
      item =>
        item.email.toLowerCase() ===
        user.email.toLowerCase(),
    );

    if (existingUser) {
      console.log(
        'Email already exists:',
        user.email,
      );

      return false;
    }

    const newUsers = [
      ...users,
      user,
    ];

    await AsyncStorage.setItem(
      USERS_KEY,
      JSON.stringify(newUsers),
    );

    console.log(
      '========== SIGNUP DATA ==========',
    );

    console.log(
      'Name:',
      user.name,
    );

    console.log(
      'Email:',
      user.email,
    );

    console.log(
      'Password:',
      user.password,
    );

    console.log(
      '=================================',
    );

    return true;

  } catch (error) {

    console.log(
      'Save user error:',
      error,
    );

    return false;
  }
};


/* =====================================================
   VALIDATE USER
===================================================== */

export const validateUser = async (
  email: string,
  password: string,
): Promise<
  'success' |
  'no-user' |
  'wrong-password'
> => {

  try {

    const users = await getUsers();

    console.log(
      '========== LOGIN CHECK =========='
    );

    console.log(
      'Email:',
      email,
    );

    console.log(
      'Password:',
      password,
    );

    console.log(
      'Stored Users:',
      users,
    );

    console.log(
      '================================='
    );


    /* FIND USER BY EMAIL */

    const user = users.find(
      item =>
        item.email.toLowerCase() ===
        email.trim().toLowerCase(),
    );


    /* EMAIL NOT FOUND */

    if (!user) {

      console.log(
        'No account found with this email:',
        email,
      );

      return 'no-user';
    }


    /* PASSWORD WRONG */

    if (user.password !== password) {

      console.log(
        'Incorrect password',
      );

      return 'wrong-password';
    }


    /* LOGIN SUCCESS */

    console.log(
      '========== LOGIN SUCCESS =========='
    );

    console.log(
      'Name:',
      user.name,
    );

    console.log(
      'Email:',
      user.email,
    );

    console.log(
      '==================================='
    );


    return 'success';

  } catch (error) {

    console.log(
      'Validate user error:',
      error,
    );

    return 'no-user';
  }
};


/* =====================================================
   LOGIN USER
   You can also use this function if needed.
===================================================== */

export const loginUser = async (
  email: string,
  password: string,
): Promise<User | null> => {

  try {

    const users = await getUsers();

    const user = users.find(
      item =>
        item.email.toLowerCase() ===
          email.trim().toLowerCase() &&
        item.password === password,
    );

    if (user) {

      console.log(
        '========== LOGIN SUCCESS =========='
      );

      console.log(
        'Name:',
        user.name,
      );

      console.log(
        'Email:',
        user.email,
      );

      console.log(
        '==================================='
      );

      return user;
    }

    console.log(
      'Login failed: Invalid email or password',
    );

    return null;

  } catch (error) {

    console.log(
      'Login error:',
      error,
    );

    return null;
  }
};


/* =====================================================
   CLEAR ALL USERS
===================================================== */

export const clearUsers = async (): Promise<void> => {

  try {

    await AsyncStorage.removeItem(
      USERS_KEY,
    );

    console.log(
      'All users deleted',
    );

  } catch (error) {

    console.log(
      'Clear users error:',
      error,
    );
  }
};