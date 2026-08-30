import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable, FlatList } from 'react-native';
import { api } from '../lib/api';

interface Turno {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: string;
}

interface LocalDetalle {
  id: string;
  nombre: string;
  direccionTexto: string;
  servicios: string[];
  canchas: { id: string; tipoDeporte: string }[];
}

export default function LocalDetalleScreen({
  localId,
  onSeleccionarTurno,
  onVolver,
}: {
  localId: string;
  onSeleccionarTurno: (turnoId: string) => void;
  onVolver: () => void;
}) {
  const [local, setLocal] = useState<LocalDetalle | null>(null);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hoy = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    setCargando(true);
    api
      .obtenerLocal(localId)
      .then(async (detalle) => {
        setLocal(detalle);
        if (detalle.canchas[0]) {
          const disponibles = await api.listarTurnos(detalle.canchas[0].id, hoy);
          setTurnos(disponibles);
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargando(false));
  }, [localId]);

  if (cargando) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !local) {
    return (
      <View style={styles.centrado}>
        <Text>{error ?? 'Local no encontrado'}</Text>
        <Pressable onPress={onVolver}>
          <Text style={styles.link}>Volver al mapa</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Pressable onPress={onVolver}>
        <Text style={styles.link}>← Volver al mapa</Text>
      </Pressable>
      <Text style={styles.titulo}>{local.nombre}</Text>
      <Text>{local.direccionTexto}</Text>
      <Text style={styles.subtitulo}>Servicios: {local.servicios.join(', ') || 'ninguno'}</Text>
      <Text style={styles.subtitulo}>Turnos disponibles hoy ({hoy}):</Text>
      <FlatList
        data={turnos.filter((t) => t.estado === 'disponible')}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => (
          <Pressable style={styles.turno} onPress={() => onSeleccionarTurno(item.id)}>
            <Text>
              {item.horaInicio} ({item.duracionMinutos} min)
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={<Text>No hay turnos disponibles hoy.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  centrado: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  titulo: { fontSize: 20, fontWeight: 'bold', marginTop: 8 },
  subtitulo: { marginTop: 12, fontWeight: '600' },
  link: { color: '#1d4ed8' },
  turno: { padding: 12, backgroundColor: '#eef2ff', borderRadius: 8, marginTop: 8 },
});
