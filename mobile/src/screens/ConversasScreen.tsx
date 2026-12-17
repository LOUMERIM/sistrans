// ---------------------------------------------------------------------
//  Aba Chat: lista as conversas das viagens do motorista. Tocar abre a
//  conversa (GET /api/chat/minhas-conversas).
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
import { listarMinhasConversas } from '../api/chat.api';
import { Conversa } from '../types/api';
import { RootStackParamList } from '../navigation/RootNavigator';
import { Cores, useCores, useEstilos } from '../theme';

export function ConversasScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const cores = useCores();
  const styles = useEstilos(criarEstilos);
  const [conversas, setConversas] = useState<Conversa[]>([]);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setConversas(await listarMinhasConversas());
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
        data={conversas}
        keyExtractor={(c) => String(c.tarefaId)}
        refreshControl={
          <RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={cores.primaria} />
        }
        contentContainerStyle={conversas.length === 0 ? styles.centralizado : { padding: 12 }}
        ListEmptyComponent={
          !carregando ? (
            <View style={styles.vazioBox}>
              <Ionicons name="chatbubbles-outline" size={48} color={cores.textoMuted} />
              <Text style={styles.vazio}>Nenhuma conversa ainda.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.7}
            onPress={() =>
              navigation.navigate('Conversa', {
                tarefaId: item.tarefaId,
                titulo: `${item.descricaoOrigem} → ${item.descricaoDestino}`,
              })
            }
          >
            <View style={styles.avatar}>
              <Ionicons name="chatbubble-ellipses" size={22} color={cores.primaria} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rota} numberOfLines={1}>
                {item.descricaoOrigem} → {item.descricaoDestino}
              </Text>
              <Text style={styles.previa} numberOfLines={1}>
                {item.ultimaMensagem
                  ? (item.ultimoRemetente === 'MOTORISTA' ? 'Você: ' : '') + item.ultimaMensagem
                  : 'Toque para conversar'}
              </Text>
            </View>
            {item.naoLidas > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeTexto}>{item.naoLidas}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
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
      gap: 12,
      backgroundColor: c.surface,
      marginBottom: 12,
      padding: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.bordaSuave,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: c.infoBg,
      justifyContent: 'center',
      alignItems: 'center',
    },
    rota: { fontSize: 15, fontWeight: '700', color: c.textoForte },
    previa: { color: c.textoSuave, marginTop: 3 },
    badge: {
      minWidth: 22,
      height: 22,
      borderRadius: 11,
      paddingHorizontal: 6,
      backgroundColor: c.perigo,
      justifyContent: 'center',
      alignItems: 'center',
    },
    badgeTexto: { color: '#fff', fontSize: 12, fontWeight: '700' },
  });
