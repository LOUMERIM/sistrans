// ---------------------------------------------------------------------
//  Ponto de entrada do app. Envolve a navegação com os provedores de
//  preferências (tema claro/escuro + app de navegação) e de auth.
//  IMPORTANTE: a task de background (tracking) é registrada por import de
//  efeito colateral — precisa acontecer no nível do módulo, antes de tudo.
// ---------------------------------------------------------------------
import 'react-native-gesture-handler';
import './src/tracking/tracking'; // registra a TaskManager.defineTask (efeito colateral)
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { AuthProvider } from './src/auth/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { PreferencesProvider } from './src/theme';

// A StatusBar é definida por área: clara sobre os headers navy do app
// (MainTabs) e conforme o tema nas telas de login (Login/DefinirSenha).

export default function App() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <PreferencesProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </PreferencesProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
