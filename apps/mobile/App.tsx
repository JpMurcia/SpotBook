import { useState } from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import MapaScreen from './src/screens/MapaScreen';
import LocalDetalleScreen from './src/screens/LocalDetalleScreen';
import ConfirmarReservaScreen from './src/screens/ConfirmarReservaScreen';

type Ruta =
  | { nombre: 'mapa' }
  | { nombre: 'localDetalle'; localId: string }
  | { nombre: 'confirmarReserva'; turnoId: string; localId: string };

export default function App() {
  const [ruta, setRuta] = useState<Ruta>({ nombre: 'mapa' });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      {ruta.nombre === 'mapa' && (
        <MapaScreen onSeleccionarLocal={(localId) => setRuta({ nombre: 'localDetalle', localId })} />
      )}
      {ruta.nombre === 'localDetalle' && (
        <LocalDetalleScreen
          localId={ruta.localId}
          onSeleccionarTurno={(turnoId) =>
            setRuta({ nombre: 'confirmarReserva', turnoId, localId: ruta.localId })
          }
          onVolver={() => setRuta({ nombre: 'mapa' })}
        />
      )}
      {ruta.nombre === 'confirmarReserva' && (
        <ConfirmarReservaScreen
          turnoId={ruta.turnoId}
          onVolver={() => setRuta({ nombre: 'localDetalle', localId: ruta.localId })}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
});
