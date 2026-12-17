// ---------------------------------------------------------------------
//  Lista as viagens atribuídas ao motorista logado (GET /api/tarefas/minhas).
//  Toque em uma viagem abre o detalhe (iniciar/concluir + rastreamento).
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
import { listarMinhasViagens } from '../api/tarefas.api';
import { Tarefa } from '../types/api';
import { RootStackParamList } from '../navigation/RootNavigator';
import { Cores, corStatusTarefa, useCores, useEstilos } from '../theme';

const ROTULO_STATUS: Record<string, string> = {
  AGENDADA: 'Agendada',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

export function MinhasViagensScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const cores = useCores();
  const styles = useEstilos(criarEstilos);
  const [viagens, setViagens] = useState<Tarefa[]>([]);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setViagens(await listarMinhasViagens());
    } catch {
      // Interceptor já trata 401; aqui poderíamos exibir um toast de erro.
    } finally {
      setCarregando(false);
    }
  }, []);

  // Recarrega sempre que a tela ganha foco (ex.: ao voltar do detalhe).
  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={viagens}
        keyExtractor={(t) => String(t.id)}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={cores.primaria} />
        }
        ListEmptyComponent={
          !carregando ? (
            <View style={styles.vazioBox}>
              <Ionicons name="clipboard-outline" size={48} color={cores.textoMuted} />
              <Text style={styles.vazio}>Nenhuma viagem atribuída.</Text>
            </View>
          ) : null
        }
        contentContainerStyle={
          viagens.length === 0 ? styles.centralizado : { padding: 12 }
        }
        renderItem={({ item }) => {
          const cor = corStatusTarefa(cores, item.statusTarefa);
          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('ViagemDetalhe', { tarefaId: item.id })}
            >
              <View style={[styles.faixa, { backgroundColor: cor }]} />
              <View style={styles.cardConteudo}>
                <View style={styles.cardTopo}>
                  <Text style={styles.rota} numberOfLines={2}>
                    {item.descricaoOrigem} → {item.descricaoDestino}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: cor + '22' }]}>
                    <View style={[styles.dot, { backgroundColor: cor }]} />
                    <Text style={[styles.badgeTexto, { color: cor }]}>
                      {ROTULO_STATUS[item.statusTarefa] ?? item.statusTarefa}
                    </Text>
                  </View>
                </View>
                <View style={styles.metaLinha}>
                  <Ionicons name="car-outline" size={15} color={cores.textoSuave} />
                  <Text style={styles.detalhe}>{item.placaVeiculo ?? 'Sem veículo'}</Text>
                  <Text style={styles.sep}>·</Text>
                  <Ionicons name="calendar-outline" size={15} color={cores.textoSuave} />
                  <Text style={styles.detalhe}>{item.dataAgendada ?? 'Sem data'}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={cores.textoMuted} />
            </TouchableOpacity>
          );
        }}
      />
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
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      marginBottom: 12,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.bordaSuave,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOpacity: 0.05,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    },
    faixa: { width: 5, alignSelf: 'stretch' },
    cardConteudo: { flex: 1, paddingVertical: 14, paddingHorizontal: 14 },
    cardTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
    rota: { flex: 1, fontSize: 15, fontWeight: '700', color: c.textoForte },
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
    metaLinha: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10 },
    detalhe: { color: c.textoSuave, fontSize: 13 },
    sep: { color: c.textoMuted, marginHorizontal: 4 },
  });
