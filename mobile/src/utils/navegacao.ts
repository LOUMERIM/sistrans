// ---------------------------------------------------------------------
//  Abre o destino da viagem no app de navegação escolhido pelo motorista
//  (Waze ou Google Maps). Usa deep link nativo com fallback para a web,
//  então funciona mesmo se o app não estiver instalado.
// ---------------------------------------------------------------------
import { Linking, Alert, Platform } from 'react-native';
import { MapsApp } from '../theme';

/** Monta a URL de navegação por endereço (texto livre) para o app escolhido. */
export function urlNavegacao(app: MapsApp, destino: string): string {
  const q = encodeURIComponent(destino.trim());
  if (app === 'waze') {
    // https://waze.com/ul abre o app se instalado, senão o site.
    return `https://waze.com/ul?q=${q}&navigate=yes`;
  }
  // Google Maps: universal link de rota por destino.
  return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

/** Abre o destino no app preferido; avisa se não houver destino. */
export async function abrirNavegacao(app: MapsApp, destino?: string | null): Promise<void> {
  const alvo = (destino ?? '').trim();
  if (!alvo) {
    Alert.alert('Sem destino', 'Esta viagem não tem um endereço de destino para navegar.');
    return;
  }
  const url = urlNavegacao(app, alvo);
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(
      'Não foi possível abrir',
      Platform.select({
        default: 'Verifique se o aplicativo de navegação está instalado.',
      }) as string,
    );
  }
}

export const rotuloMapsApp: Record<MapsApp, string> = {
  waze: 'Waze',
  google: 'Google Maps',
};
