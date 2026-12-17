// ---------------------------------------------------------------------
//  Navegação raiz. Alterna entre login, 1º acesso e o app (abas inferiores).
//  As telas de detalhe (viagem, conversa, nova ocorrência, configurações)
//  ficam na pilha raiz, acima das abas, com header próprio e botão voltar.
//  O tema de navegação (fundos e headers nativos) acompanha claro/escuro.
// ---------------------------------------------------------------------
import React, { useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  Theme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { usePrefs } from '../theme';
import { LoginScreen } from '../screens/LoginScreen';
import { DefinirSenhaScreen } from '../screens/DefinirSenhaScreen';
import { MainTabs } from './MainTabs';
import { ViagemDetalheScreen } from '../screens/ViagemDetalheScreen';
import { ConversaScreen } from '../screens/ConversaScreen';
import { NovaOcorrenciaScreen } from '../screens/NovaOcorrenciaScreen';
import { ConfiguracoesScreen } from '../screens/ConfiguracoesScreen';

export type RootStackParamList = {
  Login: undefined;
  DefinirSenha: undefined;
  MainTabs: undefined;
  ViagemDetalhe: { tarefaId: number };
  Conversa: { tarefaId: number; titulo?: string };
  NovaOcorrencia: { tarefaId?: number };
  Configuracoes: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { carregando, sessao } = useAuth();
  const { cores, escuro } = usePrefs();

  const navTheme = useMemo<Theme>(() => {
    const base = escuro ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: cores.primaria,
        background: cores.fundo,
        card: cores.barra,
        text: cores.textoForte,
        border: cores.bordaSuave,
        notification: cores.perigo,
      },
    };
  }, [cores, escuro]);

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: cores.fundo }}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: cores.barra },
          headerTintColor: cores.textoForte,
          headerTitleStyle: { color: cores.textoForte },
          contentStyle: { backgroundColor: cores.fundo },
        }}
      >
        {!sessao ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : sessao.primeiroAcesso ? (
          <Stack.Screen name="DefinirSenha" component={DefinirSenhaScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="ViagemDetalhe" component={ViagemDetalheScreen} options={{ title: 'Viagem' }} />
            <Stack.Screen name="Conversa" component={ConversaScreen} options={{ title: 'Conversa' }} />
            <Stack.Screen name="NovaOcorrencia" component={NovaOcorrenciaScreen} options={{ title: 'Nova ocorrência' }} />
            <Stack.Screen name="Configuracoes" component={ConfiguracoesScreen} options={{ title: 'Configurações' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
