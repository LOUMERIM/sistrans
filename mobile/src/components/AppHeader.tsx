// ---------------------------------------------------------------------
//  Cabeçalho padronizado (igual ao web): barra clara com borda fina,
//  marca "SisTran" à esquerda; à direita o atalho de tema (sol/lua),
//  o acesso às configurações e o usuário logado.
// ---------------------------------------------------------------------
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { Cores, useEstilos, usePrefs } from '../theme';
import { useAuth } from '../auth/AuthContext';
import { RootStackParamList } from '../navigation/RootNavigator';


export function AppHeader() {
  const insets = useSafeAreaInsets();
  const { sessao } = useAuth();
  const { escuro, alternarTema } = usePrefs();
  const styles = useEstilos(criarEstilos);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const primeiroNome = (sessao?.nome?.trim() || 'Motorista').split(' ')[0];
  const cores = useEstilos((c: Cores) => c);
  const BRANCO = cores.textoForte;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <View style={styles.marcaBox}>
        <View style={styles.logo}>
          <MaterialCommunityIcons name="car-side" size={20} color="#FFFFFF" />
        </View>
        <Text style={styles.marca}>Sis<Text style={styles.marcaDestaque}>Tran</Text></Text>
      </View>

      <View style={styles.acoes}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={alternarTema}
          accessibilityLabel="Alternar tema claro/escuro"
        >
          <Ionicons name={escuro ? 'sunny-outline' : 'moon-outline'} size={20} color={BRANCO} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('Configuracoes')}
          accessibilityLabel="Configurações"
        >
          <Ionicons name="settings-outline" size={20} color={BRANCO} />
        </TouchableOpacity>

        <View style={styles.usuarioChip}>
          <Ionicons name="person-circle" size={20} color={BRANCO} />
          <Text style={styles.usuario} numberOfLines={1}>{primeiroNome}</Text>
        </View>
      </View>
    </View>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingBottom: 12,
      backgroundColor: c.barra,
      borderBottomWidth: 1,
      borderBottomColor: c.borda,
    },
    marcaBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    logo: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#1F3A5F', justifyContent: 'center', alignItems: 'center', borderBottomWidth: 3, borderBottomColor: c.accent },
    marca: { fontSize: 21, fontWeight: '800', color: c.textoForte },
    marcaDestaque: { color: c.accent },
    acoes: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    iconBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: c.borda,
      backgroundColor: c.surface,
    },
    usuarioChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      maxWidth: 120,
      marginLeft: 2,
      paddingHorizontal: 8,
      paddingVertical: 7,
      borderRadius: 12,
      backgroundColor: c.surfaceAlt,
    },
    usuario: { fontSize: 13, fontWeight: '700', color: c.textoForte },
  });
