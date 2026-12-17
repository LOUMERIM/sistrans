// ---------------------------------------------------------------------
//  1º acesso do motorista: definir a senha. Aparece logo após o primeiro
//  login (quando LoginResponse.primeiroAcesso = true) e chama
//  PATCH /api/auth/motorista/senha com o token de 1º acesso.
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

export function DefinirSenhaScreen() {
  const { definirSenha } = useAuth();
  const cores = useCores();
  const { escuro } = usePrefs();
  const styles = useEstilos(criarEstilos);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function onSalvar() {
    if (senha.length < 8) {
      Alert.alert('Atenção', 'A senha deve ter no mínimo 8 caracteres.');
      return;
    }
    if (senha !== confirmacao) {
      Alert.alert('Atenção', 'As senhas não conferem.');
      return;
    }
    setEnviando(true);
    try {
      await definirSenha(senha);
    } catch {
      Alert.alert('Erro', 'Não foi possível definir a senha. Tente novamente.');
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
      <View style={styles.logo}>
        <MaterialCommunityIcons name="shield-key" size={36} color={cores.onPrimary} />
      </View>
      <Text style={styles.titulo}>Primeiro acesso</Text>
      <Text style={styles.subtitulo}>Defina uma senha para continuar.</Text>

      <View style={styles.campo}>
        <Ionicons name="lock-closed-outline" size={20} color={cores.textoMuted} />
        <TextInput
          style={styles.input}
          placeholder="Nova senha (mín. 8 caracteres)"
          placeholderTextColor={cores.textoMuted}
          secureTextEntry
          value={senha}
          onChangeText={setSenha}
        />
      </View>
      <View style={styles.campo}>
        <Ionicons name="lock-closed-outline" size={20} color={cores.textoMuted} />
        <TextInput
          style={styles.input}
          placeholder="Confirmar senha"
          placeholderTextColor={cores.textoMuted}
          secureTextEntry
          value={confirmacao}
          onChangeText={setConfirmacao}
        />
      </View>

      <TouchableOpacity
        style={[styles.botao, enviando && styles.desabilitado]}
        onPress={onSalvar}
        disabled={enviando}
      >
        {enviando ? (
          <ActivityIndicator color={cores.onPrimary} />
        ) : (
          <Text style={styles.botaoTexto}>Salvar e entrar</Text>
        )}
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: c.fundo },
    logo: {
      width: 68, height: 68, borderRadius: 20,
      backgroundColor: c.primaria,
      alignSelf: 'center',
      justifyContent: 'center', alignItems: 'center',
      marginBottom: 16,
    },
    titulo: { fontSize: 26, fontWeight: '800', textAlign: 'center', color: c.textoForte },
    subtitulo: { fontSize: 15, textAlign: 'center', color: c.textoSuave, marginBottom: 28 },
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
    desabilitado: { opacity: 0.6 },
    botaoTexto: { color: c.onPrimary, fontSize: 16, fontWeight: '700' },
  });
