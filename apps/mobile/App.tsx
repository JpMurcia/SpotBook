import { useEffect, useState } from 'react';
import { SafeAreaView, ActivityIndicator, BackHandler, Platform, StatusBar as BarraNativa } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { Usuario } from '@spotbook/shared-types';
import './global.css';
import MapaScreen from './src/screens/MapaScreen';
import LocalDetalleScreen from './src/screens/LocalDetalleScreen';
import ConfirmarReservaScreen from './src/screens/ConfirmarReservaScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import PerfilScreen from './src/screens/PerfilScreen';
import MisReservasScreen from './src/screens/MisReservasScreen';
import TabBar, { type Pestana } from './src/components/TabBar';
import { api, setAccessToken, setRefreshToken } from './src/lib/api';
import * as session from './src/lib/session';
import type { DatosReserva } from './src/lib/types';

type Ruta =
  | { nombre: 'login' }
  | { nombre: 'registro' }
  | { nombre: 'mapa'; enfocarBusqueda?: boolean }
  | { nombre: 'localDetalle'; localId: string; canchaId?: string }
  | { nombre: 'confirmarReserva'; turnoId: string; localId: string; datos: DatosReserva }
  | { nombre: 'misReservas' }
  | { nombre: 'perfil' };

const PESTANAS_RUTA: Record<Pestana, Ruta['nombre']> = {
  inicio: 'mapa',
  buscar: 'mapa',
  reservas: 'misReservas',
  perfil: 'perfil',
};

export default function App() {
  const [ruta, setRuta] = useState<Ruta>({ nombre: 'login' });
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [verificandoSesion, setVerificandoSesion] = useState(true);

  useEffect(() => {
    (async () => {
      const sesion = await session.leerSesion();
      if (!sesion) {
        setVerificandoSesion(false);
        return;
      }
      setRefreshToken(sesion.refreshToken);
      if (sesion.usuario) setUsuario(sesion.usuario as unknown as Usuario);
      try {
        const { accessToken } = await api.refresh(sesion.refreshToken);
        setAccessToken(accessToken);
        await session.guardarSesion({
          accessToken,
          refreshToken: sesion.refreshToken,
          usuario: sesion.usuario,
        });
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

  // El botón "atrás" de Android vuelve una pantalla en vez de cerrar la app.
  useEffect(() => {
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      if (ruta.nombre === 'registro') setRuta({ nombre: 'login' });
      else if (ruta.nombre === 'confirmarReserva') {
        setRuta({ nombre: 'localDetalle', localId: ruta.localId, canchaId: ruta.datos.canchaId });
      } else if (['localDetalle', 'misReservas', 'perfil'].includes(ruta.nombre)) {
        setRuta({ nombre: 'mapa' });
      } else return false;
      return true;
    });
    return () => atras.remove();
  }, [ruta]);

  function onAutenticado(usuarioAutenticado: Usuario) {
    setUsuario(usuarioAutenticado);
    setRuta({ nombre: 'mapa' });
  }

  function cerrarSesion() {
    session.borrarSesion();
    setAccessToken(null);
    setRefreshToken(null);
    setUsuario(null);
    setRuta({ nombre: 'login' });
  }

  const mostrarTabBar =
    !!usuario && (ruta.nombre === 'mapa' || ruta.nombre === 'misReservas' || ruta.nombre === 'perfil');
  const pestanaActiva: Pestana =
    ruta.nombre === 'misReservas'
      ? 'reservas'
      : ruta.nombre === 'perfil'
        ? 'perfil'
        : ruta.nombre === 'mapa' && ruta.enfocarBusqueda
          ? 'buscar'
          : 'inicio';

  if (verificandoSesion) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-dark">
        <StatusBar style="light" />
        <ActivityIndicator color="#22c55e" />
      </SafeAreaView>
    );
  }

  // Las pantallas de acceso son oscuras; el resto, claras.
  const oscura = ruta.nombre === 'login' || ruta.nombre === 'registro';

  return (
    <SafeAreaView
      className={`flex-1 ${oscura ? 'bg-surface-dark' : 'bg-white'}`}
      // SafeAreaView no descuenta la barra de estado en Android.
      style={{ paddingTop: Platform.OS === 'android' ? BarraNativa.currentHeight : 0 }}
    >
      <StatusBar style={oscura ? 'light' : 'dark'} />
      <SafeAreaView className="flex-1">
        {ruta.nombre === 'login' && (
          <LoginScreen onLoginExitoso={onAutenticado} onIrARegistro={() => setRuta({ nombre: 'registro' })} />
        )}
        {ruta.nombre === 'registro' && (
          <RegistroScreen onRegistroExitoso={onAutenticado} onVolver={() => setRuta({ nombre: 'login' })} />
        )}
        {ruta.nombre === 'mapa' && (
          <MapaScreen
            usuario={usuario}
            enfocarBusqueda={!!ruta.enfocarBusqueda}
            onSeleccionarLocal={(localId, canchaId) =>
              setRuta({ nombre: 'localDetalle', localId, canchaId })
            }
          />
        )}
        {ruta.nombre === 'localDetalle' && (
          <LocalDetalleScreen
            localId={ruta.localId}
            canchaPreferidaId={ruta.canchaId}
            onSeleccionarTurno={(turnoId, datos) =>
              setRuta({ nombre: 'confirmarReserva', turnoId, localId: ruta.localId, datos })
            }
            onVolver={() => setRuta({ nombre: 'mapa' })}
          />
        )}
        {ruta.nombre === 'confirmarReserva' && (
          <ConfirmarReservaScreen
            turnoId={ruta.turnoId}
            datos={ruta.datos}
            onVolver={() =>
              setRuta({ nombre: 'localDetalle', localId: ruta.localId, canchaId: ruta.datos.canchaId })
            }
            onSesionExpirada={cerrarSesion}
            onVerReservas={() => setRuta({ nombre: 'misReservas' })}
          />
        )}
        {ruta.nombre === 'misReservas' && <MisReservasScreen />}
        {ruta.nombre === 'perfil' && usuario && (
          <PerfilScreen usuario={usuario} onCerrarSesion={cerrarSesion} />
        )}
      </SafeAreaView>
      {mostrarTabBar && (
        <TabBar
          activa={pestanaActiva}
          onCambiar={(pestana) =>
            setRuta({ nombre: PESTANAS_RUTA[pestana], enfocarBusqueda: pestana === 'buscar' } as Ruta)
          }
        />
      )}
    </SafeAreaView>
  );
}
