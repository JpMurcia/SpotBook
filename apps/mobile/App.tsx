import { useEffect, useState } from 'react';
import { SafeAreaView, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import './global.css';
import MapaScreen from './src/screens/MapaScreen';
import LocalDetalleScreen from './src/screens/LocalDetalleScreen';
import ConfirmarReservaScreen from './src/screens/ConfirmarReservaScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import { api, setAccessToken, setRefreshToken } from './src/lib/api';
import * as session from './src/lib/session';

type Ruta =
  | { nombre: 'login' }
  | { nombre: 'registro' }
  | { nombre: 'mapa' }
  | { nombre: 'localDetalle'; localId: string }
  | { nombre: 'confirmarReserva'; turnoId: string; localId: string };

export default function App() {
  const [ruta, setRuta] = useState<Ruta>({ nombre: 'login' });
  const [verificandoSesion, setVerificandoSesion] = useState(true);

  useEffect(() => {
    (async () => {
      const sesion = await session.leerSesion();
      if (!sesion) {
        setVerificandoSesion(false);
        return;
      }
      setRefreshToken(sesion.refreshToken);
      try {
        const { accessToken } = await api.refresh(sesion.refreshToken);
        setAccessToken(accessToken);
        await session.guardarSesion({ accessToken, refreshToken: sesion.refreshToken });
        setRuta({ nombre: 'mapa' });
      } catch {
        await session.borrarSesion();
        setAccessToken(null);
        setRefreshToken(null);
      } finally {
        setVerificandoSesion(false);
      }
    })();
  }, []);

  function cerrarSesion() {
    session.borrarSesion();
    setAccessToken(null);
    setRefreshToken(null);
    setRuta({ nombre: 'login' });
  }

  if (verificandoSesion) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-dark">
        <StatusBar style="light" />
        <ActivityIndicator color="#22c55e" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="auto" />
      {ruta.nombre === 'login' && (
        <LoginScreen
          onLoginExitoso={() => setRuta({ nombre: 'mapa' })}
          onIrARegistro={() => setRuta({ nombre: 'registro' })}
        />
      )}
      {ruta.nombre === 'registro' && (
        <RegistroScreen
          onRegistroExitoso={() => setRuta({ nombre: 'mapa' })}
          onVolver={() => setRuta({ nombre: 'login' })}
        />
      )}
      {ruta.nombre === 'mapa' && (
        <MapaScreen
          onSeleccionarLocal={(localId) => setRuta({ nombre: 'localDetalle', localId })}
          onCerrarSesion={cerrarSesion}
        />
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
          onSesionExpirada={cerrarSesion}
        />
      )}
    </SafeAreaView>
  );
}
