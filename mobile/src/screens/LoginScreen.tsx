// ---------------------------------------------------------------------
//  Tela de login do motorista. Entra com o E-MAIL cadastrado no campo
//  "login" (o backend identifica o motorista por ele). No 1º acesso a
//  senha pode vir vazia; a resposta traz primeiroAcesso=true.
// ---------------------------------------------------------------------
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth/AuthContext';
import { Cores, useCores, useEstilos, usePrefs } from '../theme';

export function LoginScreen() {
  const { entrar } = useAuth();
  const cores = useCores();
  const { escuro, alternarTema } = usePrefs();
  const styles = useEstilos(criarEstilos);
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function onEntrar() {
    if (!login.trim()) {
      Alert.alert('Atenção', 'Informe o e-mail.');
      return;
    }
    setEnviando(true);
    try {
      await entrar(login.trim(), senha);
    } catch (e: any) {
      const msg =
        e?.response?.status === 401 || e?.response?.status === 403
          ? 'Credenciais inválidas.'
          : 'Não foi possível conectar. Verifique a rede e o endereço da API.';
      Alert.alert('Erro no login', msg);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style={escuro ? 'light' : 'dark'} />
      <TouchableOpacity style={styles.temaBtn} onPress={alternarTema} accessibilityLabel="Alternar tema">
        <Ionicons name={escuro ? 'sunny-outline' : 'moon-outline'} size={22} color={cores.textoSuave} />
      </TouchableOpacity>

      <View style={styles.logo}>
        <MaterialCommunityIcons name="car-side" size={40} color={cores.onPrimary} />
      </View>
      <Text style={styles.titulo}>SisTran</Text>
      <Text style={styles.subtitulo}>Aplicativo do Motorista</Text>

      <View style={styles.campo}>
        <Ionicons name="mail-outline" size={20} color={cores.textoMuted} />
        <TextInput
          style={styles.input}
          placeholder="E-mail"
          placeholderTextColor={cores.textoMuted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          value={login}
          onChangeText={setLogin}
        />
      </View>
      <View style={styles.campo}>
        <Ionicons name="lock-closed-outline" size={20} color={cores.textoMuted} />
        <TextInput
          style={styles.input}
          placeholder="Senha"
          placeholderTextColor={cores.textoMuted}
          secureTextEntry
          value={senha}
          onChangeText={setSenha}
        />
      </View>

      <TouchableOpacity
        style={[styles.botao, enviando && styles.botaoDesabilitado]}
        onPress={onEntrar}
        disabled={enviando}
      >
        {enviando ? (
          <ActivityIndicator color={cores.onPrimary} />
        ) : (
          <Text style={styles.botaoTexto}>Entrar</Text>
        )}
      </TouchableOpacity>

      <Text style={styles.rodape}>SisTran · Sistema de Gestão de Transporte</Text>
    </KeyboardAvoidingView>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: c.fundo },
    temaBtn: { position: 'absolute', top: 48, right: 20, padding: 10 },
    logo: {
      width: 76, height: 76, borderRadius: 22,
      backgroundColor: c.primaria,
      alignSelf: 'center',
      justifyContent: 'center', alignItems: 'center',
      marginBottom: 18,
    },
    titulo: { fontSize: 32, fontWeight: '800', textAlign: 'center', color: c.textoForte },
    subtitulo: { fontSize: 15, textAlign: 'center', color: c.textoSuave, marginBottom: 32 },
    campo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      borderWidth: 1,
      borderColor: c.borda,
      borderRadius: 12,
      paddingHorizontal: 14,
      marginBottom: 14,
      backgroundColor: c.surface,
    },
    input: { flex: 1, paddingVertical: 14, fontSize: 16, color: c.textoForte },
    botao: {
      backgroundColor: c.primaria,
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      marginTop: 8,
    },
    botaoDesabilitado: { opacity: 0.6 },
    botaoTexto: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
    rodape: { textAlign: 'center', color: c.textoMuted, fontSize: 12, marginTop: 28 },
  });
