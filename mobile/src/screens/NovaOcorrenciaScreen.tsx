// ---------------------------------------------------------------------
//  Registrar nova ocorrência: escolhe a viagem, o tipo, descreve e (opcional)
//  informa a localização. POST /api/ocorrencias.
// ---------------------------------------------------------------------
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { listarMinhasViagens } from '../api/tarefas.api';
import { criarOcorrencia } from '../api/ocorrencias.api';
import { Tarefa, TipoOcorrencia } from '../types/api';
import { Cores, rotulosTipoOcorrencia, useCores, useEstilos } from '../theme';

const TIPOS: TipoOcorrencia[] = [
  'ACIDENTE',
  'AVARIA_CARGA',
  'PROBLEMA_MECANICO',
  'ATRASO',
  'DESVIO_ROTA',
  'OUTRO',
];

export function NovaOcorrenciaScreen() {
  const navigation = useNavigation();
  const cores = useCores();
  const styles = useEstilos(criarEstilos);
  const [viagens, setViagens] = useState<Tarefa[]>([]);
  const [tarefaId, setTarefaId] = useState<number | null>(null);
  const [tipo, setTipo] = useState<TipoOcorrencia | null>(null);
  const [descricao, setDescricao] = useState('');
  const [localizacao, setLocalizacao] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const lista = await listarMinhasViagens();
        setViagens(lista);
        // Pré-seleciona uma viagem em andamento, se houver.
        const emAndamento = lista.find((t) => t.statusTarefa === 'EM_ANDAMENTO');
        setTarefaId((emAndamento ?? lista[0])?.id ?? null);
      } catch {
        /* interceptor trata 401 */
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  async function onSalvar() {
    if (!tarefaId) {
      Alert.alert('Atenção', 'Selecione a viagem.');
      return;
    }
    if (!tipo) {
      Alert.alert('Atenção', 'Selecione o tipo da ocorrência.');
      return;
    }
    if (!descricao.trim()) {
      Alert.alert('Atenção', 'Descreva a ocorrência.');
      return;
    }
    setEnviando(true);
    try {
      await criarOcorrencia({
        tarefaId,
        tipo,
        descricao: descricao.trim(),
        localizacao: localizacao.trim() || null,
      });
      Alert.alert('Pronto', 'Ocorrência registrada.');
      navigation.goBack();
    } catch {
      Alert.alert('Erro', 'Não foi possível registrar a ocorrência.');
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.label}>Viagem</Text>
      {viagens.length === 0 ? (
        <Text style={styles.aviso}>Você não tem viagens para vincular.</Text>
      ) : (
        viagens.map((v) => (
          <TouchableOpacity
            key={v.id}
            style={[styles.opcao, tarefaId === v.id && styles.opcaoAtiva]}
            onPress={() => setTarefaId(v.id)}
          >
            <Text style={[styles.opcaoTexto, tarefaId === v.id && styles.opcaoTextoAtivo]}>
              {v.descricaoOrigem} → {v.descricaoDestino} ({v.statusTarefa})
            </Text>
          </TouchableOpacity>
        ))
      )}

      <Text style={styles.label}>Tipo</Text>
      <View style={styles.chips}>
        {TIPOS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.chip, tipo === t && styles.chipAtivo]}
            onPress={() => setTipo(t)}
          >
            <Text style={[styles.chipTexto, tipo === t && styles.chipTextoAtivo]}>
              {rotulosTipoOcorrencia[t]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Descrição</Text>
      <TextInput
        style={[styles.input, styles.textarea]}
        placeholder="O que aconteceu?"
        placeholderTextColor={cores.textoMuted}
        value={descricao}
        onChangeText={setDescricao}
        multiline
        maxLength={2000}
      />

      <Text style={styles.label}>Localização (opcional)</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex.: BR-174, km 180"
        placeholderTextColor={cores.textoMuted}
        value={localizacao}
        onChangeText={setLocalizacao}
        maxLength={255}
      />

      <TouchableOpacity
        style={[styles.botao, enviando && styles.botaoOff]}
        onPress={onSalvar}
        disabled={enviando}
      >
        {enviando ? (
          <ActivityIndicator color={cores.onPrimary} />
        ) : (
          <Text style={styles.botaoTexto}>Registrar ocorrência</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.fundo },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: c.fundo },
    label: { fontSize: 14, fontWeight: '700', color: c.textoForte, marginTop: 16, marginBottom: 8 },
    aviso: { color: c.textoSuave },
    opcao: {
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: 10,
      padding: 12,
      marginBottom: 8,
      backgroundColor: c.surface,
    },
    opcaoAtiva: { borderColor: c.primaria, backgroundColor: c.infoBg },
    opcaoTexto: { color: c.texto },
    opcaoTextoAtivo: { color: c.primaria, fontWeight: '700' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: 20,
      paddingHorizontal: 14,
      paddingVertical: 8,
      backgroundColor: c.surface,
    },
    chipAtivo: { borderColor: c.primaria, backgroundColor: c.primaria },
    chipTexto: { color: c.texto },
    chipTextoAtivo: { color: c.onPrimary, fontWeight: '700' },
    input: {
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: 10,
      padding: 12,
      fontSize: 15,
      color: c.textoForte,
      backgroundColor: c.surface,
    },
    textarea: { minHeight: 100, textAlignVertical: 'top' },
    botao: {
      backgroundColor: c.primaria,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      marginTop: 24,
      marginBottom: 40,
    },
    botaoOff: { opacity: 0.6 },
    botaoTexto: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
  });
