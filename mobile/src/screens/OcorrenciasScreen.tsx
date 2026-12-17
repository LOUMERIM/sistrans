// ---------------------------------------------------------------------
//  Aba Ocorrências: lista as ocorrências registradas pelo motorista, com
//  botão flutuante para registrar uma nova (GET /api/ocorrencias/minhas).
// ---------------------------------------------------------------------
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { listarMinhasOcorrencias } from '../api/ocorrencias.api';
import { Ocorrencia } from '../types/api';
import { RootStackParamList } from '../navigation/RootNavigator';
import {
  Cores,
  corStatusOcorrencia,
  rotulosTipoOcorrencia,
  useCores,
  useEstilos,
} from '../theme';

const ROTULO_STATUS: Record<string, string> = {
  REGISTRADA: 'Registrada',
  EM_ANALISE: 'Em análise',
  RESOLVIDA: 'Resolvida',
};

export function OcorrenciasScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const cores = useCores();
  const styles = useEstilos(criarEstilos);
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setOcorrencias(await listarMinhasOcorrencias());
    } catch {
      /* interceptor trata 401 */
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={ocorrencias}
        keyExtractor={(o) => String(o.id)}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={cores.primaria} />
        }
        contentContainerStyle={
          ocorrencias.length === 0 ? styles.centralizado : { padding: 12, paddingBottom: 90 }
        }
        ListEmptyComponent={
          !carregando ? (
            <View style={styles.vazioBox}>
              <Ionicons name="alert-circle-outline" size={48} color={cores.textoMuted} />
              <Text style={styles.vazio}>Nenhuma ocorrência registrada.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const cor = corStatusOcorrencia(cores, item.status);
          return (
            <View style={styles.card}>
              <View style={styles.cardTopo}>
                <Text style={styles.tipo}>
                  {rotulosTipoOcorrencia[item.tipo] ?? item.tipo}
                </Text>
                <View style={[styles.badge, { backgroundColor: cor + '22' }]}>
                  <View style={[styles.dot, { backgroundColor: cor }]} />
                  <Text style={[styles.badgeTexto, { color: cor }]}>
                    {ROTULO_STATUS[item.status] ?? item.status}
                  </Text>
                </View>
              </View>
              {!!item.rotaTarefa && <Text style={styles.rota}>{item.rotaTarefa}</Text>}
              <Text style={styles.descricao} numberOfLines={3}>{item.descricao}</Text>
              {!!item.comentarioAdmin && (
                <View style={styles.comentarioBox}>
                  <Ionicons name="chatbox-ellipses-outline" size={14} color={cores.textoSuave} />
                  <Text style={styles.comentario}>{item.comentarioAdmin}</Text>
                </View>
              )}
            </View>
          );
        }}
      />

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('NovaOcorrencia', {})}
      >
        <Ionicons name="add" size={28} color={cores.onPrimary} />
      </TouchableOpacity>
    </View>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.fundo },
    centralizado: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    vazioBox: { alignItems: 'center', gap: 10 },
    vazio: { textAlign: 'center', color: c.textoSuave, fontSize: 16 },
    card: {
      backgroundColor: c.surface,
      marginBottom: 12,
      padding: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.bordaSuave,
    },
    cardTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    tipo: { flex: 1, fontSize: 15, fontWeight: '800', color: c.textoForte },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderRadius: 20,
      paddingHorizontal: 9,
      paddingVertical: 4,
    },
    dot: { width: 7, height: 7, borderRadius: 4 },
    badgeTexto: { fontSize: 11, fontWeight: '800' },
    rota: { color: c.primaria, marginTop: 6, fontWeight: '600' },
    descricao: { color: c.texto, marginTop: 6 },
    comentarioBox: {
      flexDirection: 'row',
      gap: 6,
      marginTop: 10,
      padding: 10,
      borderRadius: 10,
      backgroundColor: c.surfaceAlt,
    },
    comentario: { flex: 1, color: c.textoSuave, fontStyle: 'italic' },
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.primaria,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 4,
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 3 },
    },
  });
