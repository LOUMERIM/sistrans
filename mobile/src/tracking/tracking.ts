// ---------------------------------------------------------------------
//  Rastreamento GPS em segundo plano.
//
//  Estratégia (base): expo-location + expo-task-manager registram uma task
//  que roda MESMO com o app em background e envia cada posição ao BACKEND
//  autenticado (POST /api/externo/rastreamento/ping — namespace dedicado ao
//  app mobile, ver ExternoRastreamentoController). O backend repassa ao
//  Traccar usando a identidade do motorista logado — assim o app nunca
//  precisa saber o rastreador_unique_id nem falar direto com o Traccar.
//
//  ┌──────────── ENDPOINT A CRIAR NO BACKEND (ver README, seção "Backend") ───┐
//  │  POST /api/externo/rastreamento/ping   (role MOTORISTA)                  │
//  │  body: { tarefaId, lat, lon, timestamp, speed, accuracy, battery }       │
//  │  → resolve o rastreador_unique_id do motorista autenticado e faz o       │
//  │    POST no OsmAnd do Traccar (porta 5055).                               │
//  └──────────────────────────────────────────────────────────────────────────┘
//
//  Produção: para tracking de alta confiabilidade (Doze, kill do SO, buffer
//  offline robusto), avalie trocar por react-native-background-geolocation
//  (transistorsoft) — a interface abaixo isola o resto do app dessa escolha.
// ---------------------------------------------------------------------
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { api } from '../api/client';
import { env } from '../config/env';
import { PingRequest, PingResponse } from '../types/api';

const TASK_NAME = 'sistrans-location-task';

// A viagem ativa cujo GPS estamos enviando. Persistido em módulo para a task
// de background ler (a task roda fora do ciclo dos componentes React).
let tarefaAtivaId: number | null = null;

export function setTarefaAtiva(id: number | null) {
  tarefaAtivaId = id;
}

// Define a task ANTES de qualquer start (requisito do expo-task-manager).
TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.warn('[tracking] erro na task:', error.message);
    return;
  }
  const { locations } = (data as { locations: Location.LocationObject[] }) ?? {};
  if (!locations?.length) return;

  for (const loc of locations) {
    const ping: PingRequest = {
      tarefaId: tarefaAtivaId,
      lat: loc.coords.latitude,
      lon: loc.coords.longitude,
      timestamp: new Date(loc.timestamp).toISOString(),
      speed: loc.coords.speed != null ? loc.coords.speed * 3.6 : null, // m/s → km/h
      accuracy: loc.coords.accuracy ?? null,
    };
    try {
      const { data } = await api.post<PingResponse>('/externo/rastreamento/ping', ping);
      // O backend diz "não continue" quando a viagem já não está mais
      // EM_ANDAMENTO (ex.: concluída pelo admin no site) — para aqui mesmo,
      // sem depender do app ter recebido o pararRastreamento() explícito.
      if (data && data.continuar === false) {
        await pararRastreamento();
        return;
      }
    } catch (e) {
      // Sem rede: o ideal é enfileirar localmente (SQLite) e reenviar depois.
      // Base atual apenas registra; ver "offline-first" no README.
      console.warn('[tracking] falha ao enviar ping (sem rede?)');
    }
  }
});

/** Pede as permissões necessárias (foreground + background). */
export async function pedirPermissoes(): Promise<boolean> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return false;
  const bg = await Location.requestBackgroundPermissionsAsync();
  return bg.status === 'granted';
}

/**
 * Começa a enviar GPS em background para a viagem informada.
 * Degrada com elegância: se o ambiente não suportar location em background
 * (ex.: rodando no Expo Go), apenas registra um aviso e NÃO lança — a viagem
 * segue iniciada normalmente, só sem rastreamento. Em um dev build o tracking
 * funciona de fato.
 */
export async function iniciarRastreamento(tarefaId: number): Promise<void> {
  setTarefaAtiva(tarefaId);
  try {
    const jaRodando = await Location.hasStartedLocationUpdatesAsync(TASK_NAME);
    if (jaRodando) return;

    await Location.startLocationUpdatesAsync(TASK_NAME, {
      accuracy: Location.Accuracy.High,
      timeInterval: env.trackingIntervalMs,
      distanceInterval: env.trackingDistanceM,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: 'SisTran — viagem em andamento',
        notificationBody: 'Sua localização está sendo registrada durante a viagem.',
        notificationColor: '#1565C0',
      },
    });
  } catch (e) {
    console.warn(
      '[tracking] rastreamento em background indisponível neste ambiente ' +
        '(use um dev build; no Expo Go não há location em background):',
      e,
    );
  }
}

/** Para o envio de GPS (ao concluir/cancelar a viagem). */
export async function pararRastreamento(): Promise<void> {
  setTarefaAtiva(null);
  const jaRodando = await Location.hasStartedLocationUpdatesAsync(TASK_NAME);
  if (jaRodando) {
    await Location.stopLocationUpdatesAsync(TASK_NAME);
  }
}
