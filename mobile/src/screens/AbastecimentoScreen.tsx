// ---------------------------------------------------------------------
//  Abastecimento: motorista registra litros + preço/litro (o app calcula o
//  total), foto do recibo (opcional) e localização (capturada automaticamente,
//  sem o motorista digitar nada). POST /api/gastos/consumo/eu (multipart).
//  O backend recalcula o valor total e resolve o endereço do local — aqui o
//  total é só pra conferência visual do motorista com o recibo físico.
// ---------------------------------------------------------------------
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Linking,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Location from 'expo-location';
import { listarMinhasViagens } from '../api/tarefas.api';
import { listarMeusAbastecimentos, registrarAbastecimento } from '../api/abastecimento.api';
import { Abastecimento, TIPOS_COMBUSTIVEL, TipoCombustivel } from '../types/api';
import { Cores, useCores, useEstilos } from '../theme';

export function AbastecimentoScreen() {
  const cores = useCores();
  const styles = useEstilos(criarEstilos);

  const [tipo, setTipo] = useState<TipoCombustivel>('Diesel');
  const [litros, setLitros] = useState('');
  const [precoLitro, setPrecoLitro] = useState('');
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [tarefaAtivaId, setTarefaAtivaId] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [historico, setHistorico] = useState<Abastecimento[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(true);

  const totalCalculado = useMemo(() => {
    const l = Number(litros.replace(',', '.'));
    const p = Number(precoLitro.replace(',', '.'));
    if (!l || !p) return null;
    return l * p;
  }, [litros, precoLitro]);

  const carregarHistorico = useCallback(async () => {
    try {
      const lista = await listarMeusAbastecimentos();
      setHistorico(lista);
    } catch {
      /* interceptor trata 401 */
    } finally {
      setCarregandoHistorico(false);
    }
  }, []);

  useEffect(() => {
    carregarHistorico();
    (async () => {
      try {
        const viagens = await listarMinhasViagens();
        const emAndamento = viagens.find((v) => v.statusTarefa === 'EM_ANDAMENTO');
        setTarefaAtivaId(emAndamento?.id ?? null);
      } catch {
        /* sem viagem ativa não bloqueia o abastecimento */
      }
    })();
  }, [carregarHistorico]);

  async function escolherFoto() {
    const permissao = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissao.granted) {
      Alert.alert('Permissão necessária', 'Autorize o uso da câmera para fotografar o recibo.');
      return;
    }
    const resultado = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (resultado.canceled || !resultado.assets?.length) return;

    // Comprime/redimensiona antes de enviar (limite do backend: 5MB).
    const manipulada = await ImageManipulator.manipulateAsync(
      resultado.assets[0].uri,
      [{ resize: { width: 1600 } }],
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG },
    );
    setFotoUri(manipulada.uri);
  }

  async function onRegistrar() {
    const l = Number(litros.replace(',', '.'));
    const p = Number(precoLitro.replace(',', '.'));
    if (!l || l <= 0) {
      Alert.alert('Atenção', 'Informe os litros abastecidos.');
      return;
    }
    if (!p || p <= 0) {
      Alert.alert('Atenção', 'Informe o preço por litro.');
      return;
    }

    setEnviando(true);
    try {
      const permissao = await Location.requestForegroundPermissionsAsync();
      if (!permissao.granted) {
        Alert.alert(
          'Localização necessária',
          'O abastecimento precisa da sua localização para registrar o local. Autorize o acesso e tente de novo.',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Abrir configurações', onPress: () => Linking.openSettings() },
          ],
        );
        return;
      }
      const posicao = await Location.getCurrentPositionAsync({});

      await registrarAbastecimento({
        tipoCombustivel: tipo,
        litrosKwh: l,
        valorUnitario: p,
        latitude: posicao.coords.latitude,
        longitude: posicao.coords.longitude,
        tarefaId: tarefaAtivaId,
        fotoUri,
      });

      Alert.alert('Pronto', 'Abastecimento registrado.');
      setLitros('');
      setPrecoLitro('');
      setFotoUri(null);
      carregarHistorico();
    } catch {
      Alert.alert('Erro', 'Não foi possível registrar o abastecimento.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.label}>Combustível</Text>
      <View style={styles.chips}>
        {TIPOS_COMBUSTIVEL.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.chip, tipo === t && styles.chipAtivo]}
            onPress={() => setTipo(t)}
          >
            <Text style={[styles.chipTexto, tipo === t && styles.chipTextoAtivo]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Litros</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex.: 45,5"
        placeholderTextColor={cores.textoMuted}
        value={litros}
        onChangeText={setLitros}
        keyboardType="decimal-pad"
      />

      <Text style={styles.label}>Preço por litro</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex.: 6,19"
        placeholderTextColor={cores.textoMuted}
        value={precoLitro}
        onChangeText={setPrecoLitro}
        keyboardType="decimal-pad"
      />

      {totalCalculado != null && (
        <Text style={styles.total}>
          Total: {totalCalculado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </Text>
      )}

      <Text style={styles.label}>Recibo (opcional)</Text>
      {fotoUri ? (
        <Image source={{ uri: fotoUri }} style={styles.preview} />
      ) : null}
      <TouchableOpacity style={styles.botaoSecundario} onPress={escolherFoto}>
        <Text style={styles.botaoSecundarioTexto}>
          {fotoUri ? 'Tirar outra foto' : 'Tirar foto do recibo'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.botao, enviando && styles.botaoOff]}
        onPress={onRegistrar}
        disabled={enviando}
      >
        {enviando ? (
          <ActivityIndicator color={cores.onPrimary} />
        ) : (
          <Text style={styles.botaoTexto}>Registrar abastecimento</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.labelHistorico}>Histórico</Text>
      {carregandoHistorico ? (
        <ActivityIndicator color={cores.primaria} style={{ marginTop: 12 }} />
      ) : historico.length === 0 ? (
        <Text style={styles.aviso}>Nenhum abastecimento registrado ainda.</Text>
      ) : (
        historico.map((a) => (
          <View key={a.id} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitulo}>
                {a.litrosKwh}L · {a.tipoCombustivel}
              </Text>
              <Text style={styles.itemSub}>
                {new Date(a.dataAbastecimento).toLocaleString('pt-BR')}
              </Text>
              {/* Endereço resolvido automaticamente pelo backend via reverse-geocode
                  (lat/lon capturados no momento do envio) — antes só aparecia no site. */}
              {a.postoLocal ? (
                <Text style={styles.itemLocal} numberOfLines={1}>
                  {a.postoLocal}
                </Text>
              ) : null}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.itemValor}>
                {a.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </Text>
              <Text style={a.temRecibo ? styles.tagOk : styles.tagExpirado}>
                {/* reciboExpiraEm só existe se algum dia teve recibo (ver
                    GastoConsumoService) — sem isso, "Recibo expirado" apareceria
                    até pra abastecimento que nunca teve foto nenhuma. */}
                {a.temRecibo ? 'Recibo' : a.reciboExpiraEm ? 'Recibo expirado' : 'Sem recibo'}
              </Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.fundo },
    label: { fontSize: 14, fontWeight: '700', color: c.textoForte, marginTop: 16, marginBottom: 8 },
    labelHistorico: {
      fontSize: 14,
      fontWeight: '700',
      color: c.textoForte,
      marginTop: 32,
      marginBottom: 8,
    },
    aviso: { color: c.textoSuave },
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
    total: { marginTop: 10, fontSize: 16, fontWeight: '700', color: c.primaria },
    preview: { width: '100%', height: 200, borderRadius: 10, marginBottom: 10 },
    botaoSecundario: {
      borderWidth: 1,
      borderColor: c.primaria,
      borderRadius: 12,
      padding: 14,
      alignItems: 'center',
    },
    botaoSecundarioTexto: { color: c.primaria, fontSize: 15, fontWeight: '700' },
    botao: {
      backgroundColor: c.primaria,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      marginTop: 24,
    },
    botaoOff: { opacity: 0.6 },
    botaoTexto: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
    item: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: 10,
      padding: 12,
      marginBottom: 8,
      backgroundColor: c.surface,
    },
    itemTitulo: { color: c.textoForte, fontWeight: '700' },
    itemSub: { color: c.textoSuave, fontSize: 12, marginTop: 2 },
    itemLocal: { color: c.textoMuted, fontSize: 11, marginTop: 2, maxWidth: 220 },
    itemValor: { color: c.textoForte, fontWeight: '700' },
    tagOk: { color: c.success, fontSize: 12, marginTop: 2 },
    tagExpirado: { color: c.textoMuted, fontSize: 12, marginTop: 2 },
  });
