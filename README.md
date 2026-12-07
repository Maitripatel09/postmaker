This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

## Template catalog

The backend exposes the public catalog at `GET /api/templates` and categories at
`GET /api/templates/categories`. After MongoDB connects, the backend upserts its
original starter catalog using stable catalog keys. Existing catalog entries and
admin edits are preserved; new starter entries are added on later starts.

The dashboard, Custom Post, and template detail screens fetch all pages of
templates from the MongoDB-backed API for the selected language. In Android
development, the API client checks `/api/health` to choose a reachable backend.
`npm run android` also forwards backend port 5000 to USB-connected devices.
Start the backend before opening the app; if using an already installed app over
USB, run `node scripts/android-backend-port-forward.js` from the project root.

Templates include localized English, Hindi, and Gujarati text; festival presets
use locale-specific backgrounds where available.

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Android UI smoke tests

The UI smoke tests use Maestro to launch the Android app and verify the welcome,
sign-up, sign-in, and forgot-password screens. They check required fields,
invalid email/password input, the sign-in password visibility toggle, and
forgot-password email validation. They do not create an account, send an OTP,
or require a running backend.

1. Install Java 17 or newer and the Maestro CLI. On Windows, download the
   `maestro.zip` package from the
   [Maestro releases page](https://github.com/mobile-dev-inc/Maestro/releases),
   extract it to `D:\Tools\Maestro`, and add `D:\Tools\Maestro\bin` to your
   user `PATH`. Restart the terminal and verify with `maestro --version`.
2. Start an Android emulator or connect an Android device, then build/install
   the app from the project root:

   ```powershell
   npm run android
   ```

3. Run the UI smoke flow from the project root:

   ```powershell
   npm run test:ui
   ```

To run a single flow directly, use:

```powershell
maestro test --test-output-dir=.maestro\test-output\welcome .maestro\flows\welcome-navigation.yaml
```

The sign-in screen flow can also be run on its own:

```powershell
maestro test --test-output-dir=.maestro\test-output\sign-in .maestro\flows\sign-in-navigation.yaml
```

To run sign-up validation on its own:

```powershell
maestro test --test-output-dir=.maestro\test-output\sign-up .maestro\flows\signup-validation.yaml
```

To run sign-in validation on its own:

```powershell
maestro test --test-output-dir=.maestro\test-output\sign-in-validation .maestro\flows\signin-validation.yaml
```

To run forgot-password validation on its own:

```powershell
maestro test --test-output-dir=.maestro\test-output\forgot-password .maestro\flows\forgot-password-validation.yaml
```

Each flow clears app state before launch so it starts on the welcome screen.
Use a test device because this removes the app's local data.
Maestro screenshots and logs are written under `.maestro/test-output/` on the
project drive.

### Optional backend sign-in check

The backend-dependent smoke tests use reserved `.invalid` email addresses. They
check the invalid-credentials response and the forgot-password "User not found"
response; the latter does not send an OTP. No real account is needed. Start the
backend (including its database connection) on port `5000`, then run:

```powershell
npm run test:ui:backend
```

Each flow clears app state and writes output under `.maestro/test-output/`.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
