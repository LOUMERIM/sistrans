// ---------------------------------------------------------------------
//  Conversa da viagem: histórico de mensagens + envio. Mensagens do
//  motorista à direita, do admin à esquerda. Abrir marca as do admin como
//  lidas (o backend cuida disso no GET).
// ---------------------------------------------------------------------
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  AppState,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { listarMensagens, enviarMensagem } from '../api/chat.api';
import { MensagemChat } from '../types/api';
import { RootStackParamList } from '../navigation/RootNavigator';
import { Cores, useCores, useEstilos } from '../theme';

export function ConversaScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Conversa'>>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const cores = useCores();
  const styles = useEstilos(criarEstilos);
  const { tarefaId, titulo } = route.params;

  const [mensagens, setMensagens] = useState<MensagemChat[]>([]);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  // A conversa só existe pro motorista enquanto a viagem está ativa 
  const [encerrada, setEncerrada] = useState(false);
  const listaRef = useRef<FlatList<MensagemChat>>(null);
  // Altura do header nativo: offset do KeyboardAvoidingView (o compositor fica
  // abaixo do header, então descontamos essa altura ao subir sobre o teclado).
  const headerHeight = useHeaderHeight();

  useEffect(() => {
    navigation.setOptions({ title: titulo ?? 'Conversa' });
  }, [navigation, titulo]);

  const carregar = useCallback(async () => {
    try {
      setMensagens(await listarMensagens(tarefaId));
    } catch (e: any) {
      if (e?.response?.status === 404) setEncerrada(true);
      /* demais erros: interceptor trata 401 */
    } finally {
      setCarregando(false);
    }
  }, [tarefaId]);

  useEffect(() => {
    carregar();
    const t = setInterval(() => {
      if (AppState.currentState === 'active' && !encerrada) carregar();
    }, 3000);
    return () => clearInterval(t);
  }, [carregar, encerrada]);

  async function onEnviar() {
    const conteudo = texto.trim();
    if (!conteudo || enviando || encerrada) return;
    setEnviando(true);
    try {
      const nova = await enviarMensagem(tarefaId, conteudo);
      setMensagens((m) => [...m, nova]);
      setTexto('');
      requestAnimationFrame(() => listaRef.current?.scrollToEnd({ animated: true }));
    } catch (e: any) {
      if (e?.response?.status === 404) setEncerrada(true);
      /* demais erros: mantém o texto para reenviar */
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
    <KeyboardAvoidingView
      style={styles.container}
      // KeyboardAvoidingView do react-native-keyboard-controller: funciona sob
      // edge-to-edge (SDK 57), onde o do core não subia o compositor no Android.
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <FlatList
        ref={listaRef}
        data={mensagens}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={styles.lista}
        onContentSizeChange={() => listaRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={<Text style={styles.vazio}>Envie a primeira mensagem.</Text>}
        renderItem={({ item }) => {
          const meu = item.remetenteTipo === 'MOTORISTA';
          return (
            <View style={[styles.bolha, meu ? styles.bolhaMinha : styles.bolhaOutro]}>
              {!meu && <Text style={styles.remetente}>{item.remetenteNome}</Text>}
              <Text style={meu ? styles.textoMeu : styles.textoOutro}>
                {item.redigida ? '[mensagem removida]' : item.conteudo}
              </Text>
            </View>
          );
        }}
      />

      {encerrada ? (
        <View style={[styles.avisoEncerrada, { paddingBottom: 12 + insets.bottom }]}>
          <Ionicons name="lock-closed" size={16} color={cores.textoMuted} />
          <Text style={styles.avisoEncerradaTexto}>
            Esta conversa foi encerrada porque a viagem foi concluída (ou cancelada).
          </Text>
        </View>
      ) : (
        <View style={[styles.barra, { paddingBottom: 8 + insets.bottom }]}>
          <TextInput
            style={styles.input}
            placeholder="Mensagem..."
            placeholderTextColor={cores.textoMuted}
            value={texto}
            onChangeText={setTexto}
            multiline
            maxLength={2000}
          />
          <TouchableOpacity
            style={[styles.enviar, (!texto.trim() || enviando) && styles.enviarOff]}
            onPress={onEnviar}
            disabled={!texto.trim() || enviando}
          >
            <Ionicons name="send" size={20} color={cores.onPrimary} />
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.fundo },
    centro: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: c.fundo },
    lista: { padding: 12, gap: 8 },
    vazio: { textAlign: 'center', color: c.textoSuave, marginTop: 24 },
    bolha: { maxWidth: '80%', padding: 10, borderRadius: 14 },
    bolhaMinha: { alignSelf: 'flex-end', backgroundColor: c.primaria, borderBottomRightRadius: 3 },
    bolhaOutro: {
      alignSelf: 'flex-start',
      backgroundColor: c.surface,
      borderBottomLeftRadius: 3,
      borderWidth: 1,
      borderColor: c.bordaSuave,
    },
    remetente: { fontSize: 11, fontWeight: '700', color: c.primaria, marginBottom: 2 },
    textoMeu: { color: c.onPrimary, fontSize: 15 },
    textoOutro: { color: c.texto, fontSize: 15 },
    barra: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 8,
      padding: 8,
      backgroundColor: c.barra,
      borderTopWidth: 1,
      borderTopColor: c.bordaSuave,
    },
    input: {
      flex: 1,
      maxHeight: 120,
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: 20,
      paddingHorizontal: 14,
      paddingVertical: 8,
      fontSize: 15,
      color: c.textoForte,
      backgroundColor: c.fundo,
    },
    enviar: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: c.primaria,
      justifyContent: 'center',
      alignItems: 'center',
    },
    enviarOff: { opacity: 0.5 },
    avisoEncerrada: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 16,
      paddingTop: 12,
      backgroundColor: c.barra,
      borderTopWidth: 1,
      borderTopColor: c.bordaSuave,
    },
    avisoEncerradaTexto: { flex: 1, color: c.textoMuted, fontSize: 13 },
  });
