// ---------------------------------------------------------------------
//  Configuração de ambiente. No Expo, variáveis com prefixo EXPO_PUBLIC_
//  são embutidas no bundle e acessíveis via process.env. Defina-as no
//  arquivo .env (veja .env.example).
//
//  ATENÇÃO ao apiUrl no mobile:
//    - Emulador Android → o host é 10.0.2.2 (não "localhost").
//    - Dispositivo físico → use o IP da máquina na LAN (ex.: 192.168.0.10).
//    - Produção → a URL pública do backend (https).
// ---------------------------------------------------------------------

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8080';

export const env = {
  /** Base da API do backend Spring (inclui o prefixo até, mas sem, /api). */
  apiUrl,
  /** Base já com /api, usada pelo cliente HTTP. */
  apiBase: `${apiUrl.replace(/\/+$/, '')}/api`,
  /** Intervalo mínimo entre envios de GPS em background (ms). */
  trackingIntervalMs: Number(process.env.EXPO_PUBLIC_TRACKING_INTERVAL_MS ?? 15000),
  /** Distância mínima (m) que dispara um novo ponto de GPS. */
  trackingDistanceM: Number(process.env.EXPO_PUBLIC_TRACKING_DISTANCE_M ?? 30),
} as const;
