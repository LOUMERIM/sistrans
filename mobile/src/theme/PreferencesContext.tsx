// ---------------------------------------------------------------------
//  Preferências do motorista: tema (claro/escuro/sistema) e app de
//  navegação (Waze/Google Maps). Persistidas no SecureStore. Fornece a
//  paleta de cores atual reativa — ao trocar o tema, a UI re-renderiza.
// ---------------------------------------------------------------------
import React, {
  createContext, useContext, useEffect, useMemo, useState, ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Cores, paletaClara, paletaEscura } from './palette';

export type ModoTema = 'claro' | 'escuro' | 'sistema';
export type MapsApp = 'waze' | 'google';

interface Prefs {
  cores: Cores;
  escuro: boolean;
  modoTema: ModoTema;
  setModoTema: (m: ModoTema) => void;
  alternarTema: () => void;
  mapsApp: MapsApp;
  setMapsApp: (m: MapsApp) => void;
}

const KEY_TEMA = 'pref.tema';
const KEY_MAPS = 'pref.maps';

const Ctx = createContext<Prefs | undefined>(undefined);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const sistema = useColorScheme(); // 'light' | 'dark' | null
  const [modoTema, setModoState] = useState<ModoTema>('sistema');
  const [mapsApp, setMapsState] = useState<MapsApp>('waze');

  // Reidrata as preferências salvas.
  useEffect(() => {
    (async () => {
      try {
        const t = await SecureStore.getItemAsync(KEY_TEMA);
        if (t === 'claro' || t === 'escuro' || t === 'sistema') setModoState(t);
        const m = await SecureStore.getItemAsync(KEY_MAPS);
        if (m === 'waze' || m === 'google') setMapsState(m);
      } catch {
        /* SecureStore indisponível: usa os padrões */
      }
    })();
  }, []);

  const escuro = modoTema === 'sistema' ? sistema === 'dark' : modoTema === 'escuro';
  const cores = escuro ? paletaEscura : paletaClara;

  const setModoTema = (m: ModoTema) => {
    setModoState(m);
    SecureStore.setItemAsync(KEY_TEMA, m).catch(() => {});
  };
  const alternarTema = () => setModoTema(escuro ? 'claro' : 'escuro');
  const setMapsApp = (m: MapsApp) => {
    setMapsState(m);
    SecureStore.setItemAsync(KEY_MAPS, m).catch(() => {});
  };

  const value = useMemo<Prefs>(
    () => ({ cores, escuro, modoTema, setModoTema, alternarTema, mapsApp, setMapsApp }),
    [cores, escuro, modoTema, mapsApp],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePrefs deve estar dentro de <PreferencesProvider>');
  return c;
}

/** Atalho: só a paleta de cores atual. */
export function useCores(): Cores {
  return usePrefs().cores;
}
