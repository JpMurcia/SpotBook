import { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Linking } from 'react-native';
import { api } from '../lib/api';
import type { CrearReservaResponse } from '@spotbook/shared-types';

export default function ConfirmarReservaScreen({
  turnoId,
  onVolver,
}: {
  turnoId: string;
  onVolver: () => void;
}) {
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState<CrearReservaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirmar() {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await api.crearReserva(turnoId);
      setResultado(respuesta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al confirmar la reserva');
    } finally {
      setCargando(false);
    }
  }

  if (resultado) {
    return (
      <View style={styles.centrado}>
        <Text style={styles.titulo}>¡Reserva confirmada!</Text>
        <Pressable style={styles.boton} onPress={() => Linking.openURL(resultado.whatsappLink)}>
          <Text style={styles.botonTexto}>Contactar al local por WhatsApp</Text>
        </Pressable>
        <Pressable onPress={onVolver}>
          <Text style={styles.link}>Volver al mapa</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.centrado}>
      <Text style={styles.titulo}>Confirmar reserva</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      {cargando ? (
        <ActivityIndicator />
      ) : (
        <Pressable style={styles.boton} onPress={confirmar}>
          <Text style={styles.botonTexto}>Confirmar</Text>
        </Pressable>
      )}
      <Pressable onPress={onVolver}>
        <Text style={styles.link}>Cancelar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centrado: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  titulo: { fontSize: 20, fontWeight: 'bold', marginBottom: 16 },
  boton: { backgroundColor: '#1d4ed8', padding: 14, borderRadius: 8, marginVertical: 8 },
  botonTexto: { color: '#fff', fontWeight: '600' },
  link: { color: '#1d4ed8', marginTop: 12 },
  error: { color: '#dc2626', marginBottom: 12 },
});
