// ---------------------------------------------------------------------
//  Configuração do Expo (equivalente ao app.json, em TS para permitir
//  lógica). Declara permissões e o plugin de localização em background.
//
//  Gere as pastas nativas com:   npx expo prebuild
//  Rode em dispositivo/emulador: npx expo run:android
// ---------------------------------------------------------------------
// "import type" (não "import" normal) — ExpoConfig é só um tipo do
// TypeScript, não existe em tempo de execução. Sem o "type" aqui, o
// transpilador do ambiente de build da EAS deixa um import de verdade no JS
// gerado, que quebra de dois jeitos diferentes dependendo do caminho usado:
//   - 'expo/config'              → "Directory import '.../expo/config' is
//     not supported" (o resolvedor ESM da EAS rejeita import de diretório).
//   - '@expo/config/build/index.js' → "does not provide an export named
//     'ExpoConfig'" (o arquivo .js não tem ExpoConfig como valor, só como tipo).
// Com "import type", nada disso importa: o import é sempre apagado antes de
// virar um require/import de verdade, em qualquer transpilador.
import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'SisTran Motorista',
  slug: 'sistrans-motorista',
  owner: 'loumerim',
  scheme: 'sistrans',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  // Ícone real do SisTran (mesma logo do favicon do site, src/assets/images/logo-icon.png
  // no projeto web — copiada/redimensionada pra cá, já que os caminhos do Expo config
  // têm que apontar pra dentro do projeto mobile). Antes disso o app usava o ícone
  // padrão de template do Expo (a seta "A" azul), nunca tinha sido trocado.
  icon: './assets/icon.png',
  android: {
    package: 'com.loumerim.sistrans.motorista',
    adaptiveIcon: {
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundColor: '#1F3A5F',
    },
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'FOREGROUND_SERVICE',
      'FOREGROUND_SERVICE_LOCATION',
      // Exigida pelo expo-task-manager: ele agenda um job PERSISTENTE para
      // entregar as localizações em background; sem esta permissão o Android
      // lança IllegalArgumentException e o app crasha ao receber o 1º ponto.
      'RECEIVE_BOOT_COMPLETED',
      'WAKE_LOCK',
    ],
  },
  ios: {
    bundleIdentifier: 'com.loumerim.sistrans.motorista',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'O SisTran usa sua localização para registrar a viagem em andamento.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'O SisTran registra sua localização durante a viagem, mesmo com o app em segundo plano.',
      UIBackgroundModes: ['location'],
    },
  },
  plugins: [
    // SDK 53+: o campo estático "splash" foi descontinuado — a splash screen
    // agora é configurada só via este plugin.
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        backgroundColor: '#1F3A5F',
        resizeMode: 'contain',
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'O SisTran registra sua localização durante a viagem, mesmo em segundo plano.',
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
      },
    ],
    // Keystore/Keychain para o JWT (token.ts). Exigido pelo expo-secure-store.
    'expo-secure-store',
    // Permite HTTP em texto claro (cleartext) no Android. Necessário para testar
    // a API por HTTP na LAN: em builds de release (preview/production) o Android
    // bloqueia cleartext por padrão (targetSdk >= 28). Em produção, use HTTPS.
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: true,
        },
      },
    ],
  ],
  extra: {
    // Vínculo com o projeto no EAS (@loumerim/sistrans-motorista). Necessário
    // porque o eas init não grava em app.config.ts dinâmico automaticamente.
    eas: {
      projectId: '994de37f-716d-438c-bfb7-2098f0876650',
    },
  },
};

export default config;
