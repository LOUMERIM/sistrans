// ---------------------------------------------------------------------
//  Configurações do motorista: aparência (tema claro/escuro/sistema) e o
//  app de navegação preferido (Waze ou Google Maps). Tudo é persistido no
//  dispositivo (SecureStore) via PreferencesContext.
// ---------------------------------------------------------------------
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Cores,
  MapsApp,
  ModoTema,
  useEstilos,
  usePrefs,
} from '../theme';
import { useAuth } from '../auth/AuthContext';

type OpTema = { valor: ModoTema; rotulo: string; icone: keyof typeof Ionicons.glyphMap };
const OPCOES_TEMA: OpTema[] = [
  { valor: 'claro', rotulo: 'Claro', icone: 'sunny-outline' },
  { valor: 'escuro', rotulo: 'Escuro', icone: 'moon-outline' },
  { valor: 'sistema', rotulo: 'Automático (sistema)', icone: 'phone-portrait-outline' },
];

type OpMaps = { valor: MapsApp; rotulo: string; sub: string; icone: keyof typeof MaterialCommunityIcons.glyphMap };
const OPCOES_MAPS: OpMaps[] = [
  { valor: 'waze', rotulo: 'Waze', sub: 'Navegação com alertas da comunidade', icone: 'waze' },
  { valor: 'google', rotulo: 'Google Maps', sub: 'Rotas e trânsito do Google', icone: 'google-maps' },
];

export function ConfiguracoesScreen() {
  const { cores, modoTema, setModoTema, mapsApp, setMapsApp } = usePrefs();
  const { sessao } = useAuth();
  const styles = useEstilos(criarEstilos);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* Perfil */}
      <View style={styles.perfil}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={26} color={cores.onPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.perfilNome} numberOfLines={1}>{sessao?.nome?.trim() || 'Motorista'}</Text>
          <Text style={styles.perfilSub}>Motorista</Text>
        </View>
      </View>

      {/* Aparência */}
      <Text style={styles.secao}>Aparência</Text>
      <View style={styles.card}>
        {OPCOES_TEMA.map((op, i) => {
          const ativo = modoTema === op.valor;
          return (
            <TouchableOpacity
              key={op.valor}
              style={[styles.linha, i > 0 && styles.linhaBorda]}
              onPress={() => setModoTema(op.valor)}
              activeOpacity={0.7}
            >
              <View style={[styles.linhaIcone, ativo && styles.linhaIconeAtivo]}>
                <Ionicons name={op.icone} size={18} color={ativo ? cores.onPrimary : cores.textoSuave} />
              </View>
              <Text style={[styles.linhaTexto, ativo && styles.linhaTextoAtivo]}>{op.rotulo}</Text>
              {ativo && <Ionicons name="checkmark-circle" size={22} color={cores.primaria} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Navegação */}
      <Text style={styles.secao}>App de navegação</Text>
      <Text style={styles.ajuda}>
        Escolha para onde o botão "Navegar" abre a rota da viagem.
      </Text>
      <View style={styles.card}>
        {OPCOES_MAPS.map((op, i) => {
          const ativo = mapsApp === op.valor;
          return (
            <TouchableOpacity
              key={op.valor}
              style={[styles.linha, i > 0 && styles.linhaBorda]}
              onPress={() => setMapsApp(op.valor)}
              activeOpacity={0.7}
            >
              <View style={[styles.linhaIcone, ativo && styles.linhaIconeAtivo]}>
                <MaterialCommunityIcons name={op.icone} size={18} color={ativo ? cores.onPrimary : cores.textoSuave} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.linhaTexto, ativo && styles.linhaTextoAtivo]}>{op.rotulo}</Text>
                <Text style={styles.linhaSub}>{op.sub}</Text>
              </View>
              {ativo && <Ionicons name="checkmark-circle" size={22} color={cores.primaria} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.rodape}>SisTran · App do Motorista</Text>
    </ScrollView>
  );
}

const criarEstilos = (c: Cores) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.fundo },
    perfil: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: c.surface,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: c.bordaSuave,
    },
    avatar: {
      width: 48, height: 48, borderRadius: 24,
      backgroundColor: c.primaria,
      justifyContent: 'center', alignItems: 'center',
    },
    perfilNome: { fontSize: 17, fontWeight: '800', color: c.textoForte },
    perfilSub: { fontSize: 13, color: c.textoSuave, marginTop: 2 },
    secao: {
      fontSize: 13, fontWeight: '800', color: c.textoSuave,
      textTransform: 'uppercase', letterSpacing: 0.6,
      marginTop: 22, marginBottom: 8, marginLeft: 4,
    },
    ajuda: { fontSize: 13, color: c.textoSuave, marginBottom: 8, marginLeft: 4 },
    card: {
      backgroundColor: c.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.bordaSuave,
      overflow: 'hidden',
    },
    linha: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
    linhaBorda: { borderTopWidth: 1, borderTopColor: c.bordaSuave },
    linhaIcone: {
      width: 34, height: 34, borderRadius: 10,
      backgroundColor: c.surfaceAlt,
      justifyContent: 'center', alignItems: 'center',
    },
    linhaIconeAtivo: { backgroundColor: c.primaria },
    linhaTexto: { flex: 1, fontSize: 15, fontWeight: '600', color: c.texto },
    linhaTextoAtivo: { color: c.textoForte, fontWeight: '800' },
    linhaSub: { fontSize: 12, color: c.textoSuave, marginTop: 2 },
    rodape: { textAlign: 'center', color: c.textoMuted, fontSize: 12, marginTop: 28 },
  });
