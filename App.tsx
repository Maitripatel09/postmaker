// import React from 'react';
// import AppNavigator from './src/AppNavigator';
// import { ThemeProvider } from './src/theme/ThemeContext';

// const App = () => {
//   return (
//     <ThemeProvider>
//       <AppNavigator />
//     </ThemeProvider>
//   );
// };

// export default App;

import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/AppNavigator';
import { ThemeProvider } from './src/theme/ThemeContext';
import { LanguageProvider } from './src/i18n/LanguageContext';

const App = () => {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <AppNavigator />
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
};

export default App;