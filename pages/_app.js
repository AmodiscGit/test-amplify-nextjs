'use client';

import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from '../src/store';
import { AuthProvider } from '../src/s48/Security/context/AuthContext';
import '../src/lib/amplify'; // Initialize Amplify configuration
import '../src/styles/globals.css';
import '../src/styles/brand-colors.css';
import '../src/styles/amostyles.css';
import '../styles/corrections.css';

export default function App({ Component, pageProps }) {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <AuthProvider>
          <Component {...pageProps} />
        </AuthProvider>
      </PersistGate>
    </Provider>
  );
}