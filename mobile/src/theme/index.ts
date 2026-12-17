// Ponto único de importação do tema. Reexporta a paleta, o contexto de
// preferências e o hook useEstilos (estilos reativos ao tema).
import { useMemo } from 'react';
import { Cores } from './palette';
import { useCores } from './PreferencesContext';

export * from './palette';
export * from './PreferencesContext';

/**
 * Cria estilos derivados da paleta atual e os memoiza. Ao trocar o tema,
 * a paleta muda e os estilos são recriados — a UI acompanha claro/escuro.
 *
 *   const styles = useEstilos(criarEstilos);
 *   const criarEstilos = (c: Cores) => StyleSheet.create({ ... });
 */
export function useEstilos<T>(criar: (c: Cores) => T): T {
  const c = useCores();
  return useMemo(() => criar(c), [c]);
}
