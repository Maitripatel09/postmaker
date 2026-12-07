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

const App = () => {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
};

export default App;