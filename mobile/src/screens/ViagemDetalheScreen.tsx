// ---------------------------------------------------------------------
//  Detalhe da viagem: iniciar (liga o rastreamento GPS em background),
//  concluir (informa o KM final e desliga o rastreamento) e navegar até o
//  destino no app preferido do motorista (Waze/Google Maps).
// ---------------------------------------------------------------------
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { buscarViagem, iniciarViagem, concluirViagem } from '../api/tarefas.api';
import {
  pedirPermissoes,
  iniciarRastreamento,
  pararRastreamento,
} from '../tracking/tracking';
import { Tarefa } from '../types/api';
import { RootStackParamList } from '../navigation/RootNavigator';
import { Cores, corStatusTarefa, useCores, useEstilos, usePrefs } from '../theme';
import { abrirNavegacao, rotuloMapsApp } from '../utils/navegacao';

const ROTULO_STATUS: Record<string, string> = {
  AGENDADA: 'Agendada',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

export function ViagemDetalheScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'ViagemDetalhe'>>();
  const navigation = useNavigation();
  const { tarefaId } = route.params;
  const cores = useCores();
  const { mapsApp } = usePrefs();
  const styles = useEstilos(criarEstilos);

  const [viagem, setViagem] = useState<Tarefa | null>(null);
  const [kmFinal, setKmFinal] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    const t = await buscarViagem(tarefaId);
    setViagem(t);
    // Rastreamento automático (sem botão): se a viagem está EM_ANDAMENTO, garante
    // que o tracking está ativo — cobre o caso de reabrir o app no meio da viagem.
    // iniciarRastreamento é idempotente (não duplica se já estiver rodando).
    if (t.statusTarefa === 'EM_ANDAMENTO') {
      const ok = await pedirPermissoes();
      if (ok) await iniciarRastreamento(t.id);
    } else {
      await pararRastreamento();
    }
  }, [tarefaId]);

  React.useEffect(() => {
    carregar();
  }, [carregar]);

  // SEC-07 (LGPD art. 9): aviso de privacidade antes de iniciar o rastreamento.
  function onIniciar() {
    Alert.alert(
      'Aviso de privacidade',
      'Durante esta viagem, sua localização (GPS) será registrada para segurança ' +
        'e gestão da frota. O rastreamento começa ao iniciar e é encerrado ao ' +
        'concluir a viagem; os dados são mantidos por tempo limitado. Deseja iniciar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Entendi e iniciar', onPress: iniciarComRastreamento },
      ],
    );
  }

  async function iniciarComRastreamento() {
    const ok = await pedirPermissoes();
    if (!ok) {
      Alert.alert(
        'Permissão necessária',
        'O app precisa da localização "o tempo todo" para registrar a viagem.',
      );
      return;
    }
    setOcupado(true);
    try {
      const atualizada = await iniciarViagem(tarefaId);
      await iniciarRastreamento(tarefaId);
      setViagem(atualizada);
    } catch {
      Alert.alert('Erro', 'Não foi possível iniciar a viagem.');
    } finally {
      setOcupado(false);
    }
  }

  async function onConcluir() {
    const km = Number(kmFinal.replace(',', '.'));
    if (!kmFinal || Number.isNaN(km)) {
      Alert.alert('Atenção', 'Informe o KM final do odômetro.');
      return;
    }
    setOcupado(true);
    try {
      const atualizada = await concluirViagem(tarefaId, { kmFinalOdometro: km });
      await pararRastreamento();
      setViagem(atualizada);
      Alert.alert('Viagem concluída', 'Obrigado!');
      navigation.goBack();
    } catch {
      Alert.alert('Erro', 'Não foi possível concluir a viagem.');
    } finally {
      setOcupado(false);
    }
  }

  if (!viagem) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  const cor = corStatusTarefa(cores, viagem.statusTarefa);
  const podeNavegar = viagem.statusTarefa === 'AGENDADA' || viagem.statusTarefa === 'EM_ANDAMENTO';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* Cartão de rota */}
      <View style={styles.card}>
        <View style={[styles.badge, { backgroundColor: cor + '22', alignSelf: 'flex-start' }]}>
          <View style={[styles.dot, { backgroundColor: cor }]} />
          <Text style={[styles.badgeTexto, { color: cor }]}>
            {ROTULO_STATUS[viagem.statusTarefa] ?? viagem.statusTarefa}
          </Text>
        </View>

        <View style={styles.rotaBox}>
          <View style={styles.rotaItem}>
            <Ionicons name="ellipse" size={12} color={cores.primaria} />
            <Text style={styles.rotaTexto}>{viagem.descricaoOrigem}</Text>
          </View>
          <View style={styles.rotaLinhaVertical} />
          <View style={styles.rotaItem}>
            <Ionicons name="location" size={14} color={cores.perigo} />
            <Text style={styles.rotaTexto}>{viagem.descricaoDestino}</Text>
          </View>
        </View>
      </View>

      {/* Detalhes */}
      <View style={styles.card}>
        <Detalhe styles={styles} cores={cores} icone="car-outline" rotulo="Veículo"
          valor={`${viagem.placaVeiculo ?? '—'} (${viagem.modeloVeiculo ?? '—'})`} />
        <View style={styles.divisor} />
        <Detalhe styles={styles} cores={cores} icone="speedometer-outline" rotulo="KM esperada"
          valor={String(viagem.kmEsperada ?? '—')} />
      </View>

      {/* Navegar */}
      {podeNavegar && (
        <TouchableOpacity
          style={styles.botaoNavegar}
          activeOpacity={0.85}
          onPress={() => abrirNavegacao(mapsApp, viagem.descricaoDestino)}
        >
          <MaterialCommunityIcons
            name={mapsApp === 'waze' ? 'waze' : 'google-maps'}
            size={20}
            color={cores.primaria}
          />
          <Text style={styles.botaoNavegarTexto}>Navegar até o destino</Text>
          <Text style={styles.botaoNavegarApp}>{rotuloMapsApp[mapsApp]}</Text>
        </TouchableOpacity>
      )}

      {/* Ações de status */}
      {viagem.statusTarefa === 'AGENDADA' && (
        <TouchableOpacity
          style={[styles.botao, { backgroundColor: cores.primaria }, ocupado && styles.desabilitado]}
          onPress={onIniciar}
          disabled={ocupado}
        >
          <Ionicons name="play" size={18} color={cores.onPrimary} />
          <Text style={styles.botaoTexto}>Iniciar viagem</Text>
        </TouchableOpacity>
      )}

      {viagem.statusTarefa === 'EM_ANDAMENTO' && (
        <View style={styles.card}>
          <Text style={styles.label}>KM final do odômetro</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={kmFinal}
            onChangeText={setKmFinal}
            placeholder="Ex.: 10850"
            placeholderTextColor={cores.textoMuted}
          />
          <TouchableOpacity
            style={[styles.botao, { backgroundColor: cores.success, marginTop: 12 }, ocupado && styles.desabilitado]}
            onPress={onConcluir}
            disabled={ocupado}
          >
            <Ionicons name="checkmark-done" size={18} color={cores.onPrimary} />
            <Text style={styles.botaoTexto}>Concluir viagem</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

function Detalhe({
  styles, cores, icone, rotulo, valor,
}: {
  styles: ReturnType<typeof criarEstilos>;
  cores: Cores;
  icone: keyof typeof Ionicons.glyphMap;
  rotulo: string;
  valor: string;
}) {
  return (
    <View style={styles.detalheLinha}>
      <View style={styles.detalheIcone}>
        <Ionicons name={icone} size={18} color={cores.primaria} />
      </View>
      <View>
        <Text style={styles.detalheRotulo}>{rotulo}</Text>
        <Text style={styles.detalheValor}>{valor}</Text>
      </View>
    </View>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.fundo },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: c.fundo },
    card: {
      backgroundColor: c.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.bordaSuave,
      padding: 16,
      marginBottom: 14,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    dot: { width: 7, height: 7, borderRadius: 4 },
    badgeTexto: { fontSize: 12, fontWeight: '800' },
    rotaBox: { marginTop: 14 },
    rotaItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rotaTexto: { flex: 1, fontSize: 16, fontWeight: '700', color: c.textoForte },
    rotaLinhaVertical: {
      width: 2,
      height: 20,
      backgroundColor: c.borda,
      marginLeft: 5,
      marginVertical: 2,
    },
    divisor: { height: 1, backgroundColor: c.bordaSuave, marginVertical: 12 },
    detalheLinha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    detalheIcone: {
      width: 36, height: 36, borderRadius: 10,
      backgroundColor: c.surfaceAlt,
      justifyContent: 'center', alignItems: 'center',
    },
    detalheRotulo: { fontSize: 12, color: c.textoSuave },
    detalheValor: { fontSize: 15, fontWeight: '700', color: c.textoForte, marginTop: 1 },
    botaoNavegar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.primaria,
      borderRadius: 14,
      padding: 16,
      marginBottom: 14,
    },
    botaoNavegarTexto: { flex: 1, fontSize: 15, fontWeight: '800', color: c.primaria },
    botaoNavegarApp: { fontSize: 12, fontWeight: '700', color: c.textoSuave },
    label: { fontSize: 14, fontWeight: '700', color: c.texto, marginBottom: 8 },
    input: {
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: 10,
      padding: 14,
      fontSize: 16,
      color: c.textoForte,
      backgroundColor: c.fundo,
    },
    botao: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 12,
      padding: 16,
    },
    desabilitado: { opacity: 0.6 },
    botaoTexto: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
  });
