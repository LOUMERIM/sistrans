// ---------------------------------------------------------------------
//  Abas inferiores (padrão do web): Viagens · Chat · Ocorrências · Sair.
//  Header comum (AppHeader) com a marca e o usuário. A aba "Sair" não navega:
//  intercepta o toque e faz logout.
// ---------------------------------------------------------------------
import React, { useEffect, useState } from 'react';
import { View, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../components/AppHeader';
import { MinhasViagensScreen } from '../screens/MinhasViagensScreen';
import { ConversasScreen } from '../screens/ConversasScreen';
import { OcorrenciasScreen } from '../screens/OcorrenciasScreen';
import { AbastecimentoScreen } from '../screens/AbastecimentoScreen';
import { contarNaoLidas } from '../api/chat.api';
import { useAuth } from '../auth/AuthContext';
import { useCores } from '../theme';

// Mesmo intervalo de polling do badge no site (admin-layout/motorista-layout).
const INTERVALO_POLLING_CHAT_MS = 15000;

export type TabParamList = {
  Viagens: undefined;
  Chat: undefined;
  Ocorrencias: undefined;
  Abastecimento: undefined;
  Sair: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

// Placeholder: a aba "Sair" nunca é renderizada (o toque é interceptado).
function Vazio() {
  return <View />;
}

export function MainTabs() {
  const { sair } = useAuth();
  const insets = useSafeAreaInsets();
  const cores = useCores();
  const [mensagensNaoLidas, setMensagensNaoLidas] = useState(0);

  useEffect(() => {
    let ativo = true;
    async function atualizar() {
      try {
        const total = await contarNaoLidas();
        if (ativo) setMensagensNaoLidas(total);
      } catch {
        /* interceptor trata 401; falha pontual não deve travar o badge */
      }
    }
    atualizar();
    const intervalo = setInterval(atualizar, INTERVALO_POLLING_CHAT_MS);
    // Atualiza também ao voltar do background — evita esperar até 15s parado.
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') atualizar();
    });
    return () => {
      ativo = false;
      clearInterval(intervalo);
      sub.remove();
    };
  }, []);

  return (
    <>
    <StatusBar style="light" />
    <Tab.Navigator
      screenOptions={{
        header: () => <AppHeader />,
        tabBarActiveTintColor: cores.primaria,
        tabBarInactiveTintColor: cores.textoSuave,
        // Soma o inset inferior (barra de navegação do Android) para a barra de
        // abas não ficar por baixo dos botões do sistema.
        tabBarStyle: {
          height: 60 + insets.bottom,
          paddingBottom: 8 + insets.bottom,
          paddingTop: 6,
          backgroundColor: cores.barra,
          borderTopColor: cores.bordaSuave,
        },
        tabBarLabelStyle: { fontSize: 12 },
      }}
    >
      <Tab.Screen
        name="Viagens"
        component={MinhasViagensScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="clipboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ConversasScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles" size={size} color={color} />
          ),
          // Badge nativo do React Navigation — mesmo "1, 2, 3+" do site.
          tabBarBadge: mensagensNaoLidas > 0 ? mensagensNaoLidas : undefined,
          tabBarBadgeStyle: { backgroundColor: cores.perigo },
        }}
      />
      <Tab.Screen
        name="Ocorrencias"
        component={OcorrenciasScreen}
        options={{
          tabBarLabel: 'Ocorrências',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="warning" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Abastecimento"
        component={AbastecimentoScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="water" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Sair"
        component={Vazio}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="log-out-outline" size={size} color={color} />
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault(); // não navega
            sair();
          },
        }}
      />
    </Tab.Navigator>
    </>
  );
}
