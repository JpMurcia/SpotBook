import { useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable, FlatList, ScrollView, Image, Linking } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ICONO_DEPORTE } from '../lib/deportes';
import { api } from '../lib/api';
import { enlacesDeContacto, type DatosContacto } from '../lib/contacto';
import { turnoYaPaso } from '../lib/horario';
import type { DatosReserva } from '../lib/types';

interface Turno {
  id: string;
  horaInicio: string;
  duracionMinutos: number;
  estado: string;
}

interface LocalDetalle extends DatosContacto {
  id: string;
  nombre: string;
  direccionTexto: string;
  fotos: { id: string; url: string; orden: number }[];
  servicios: string[];
  canchas: { id: string; tipoDeporte: string; tarifaDiurna: string; tarifaNocturna: string; canchaNombre: string; nombre: string | null; superficie: string | null; dimensiones: string | null }[];
}

const DEPORTE_LABEL: Record<string, string> = {
  futbol_5: 'Fútbol 5',
  futbol_7: 'Fútbol 7',
  futbol_11: 'Fútbol 11',
  voleibol: 'Voleibol',
  padel: 'Pádel',
};

const SERVICIO_LABEL: Record<string, string> = {
  iluminacion_nocturna: 'Iluminación nocturna 💡',
  parqueadero: 'Parqueadero 🅿️',
  vestidores: 'Vestidores 🚿',
  cafeteria: 'Cafetería ☕',
  wifi: 'WiFi 📶',
};

const SUPERFICIE_LABEL: Record<string, string> = {
  sintetica: 'Sintética',
  cesped: 'Césped',
  madera: 'Madera',
  arena: 'Arena',
};

const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

function proximosDias(cantidad: number): { fecha: string; dow: string; num: number }[] {
  return Array.from({ length: cantidad }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      fecha: new Intl.DateTimeFormat('en-CA').format(d),
      dow: DOW[d.getDay()],
      num: d.getDate(),
    };
  });
}

export default function LocalDetalleScreen({
  localId,
  canchaPreferidaId,
  onSeleccionarTurno,
  onVolver,
}: {
  localId: string;
  /** La cancha del pin o la tarjeta desde donde se llegó (ya respeta el filtro de deporte). */
  canchaPreferidaId?: string;
  onSeleccionarTurno: (turnoId: string, datos: DatosReserva) => void;
  onVolver: () => void;
}) {
  const [local, setLocal] = useState<LocalDetalle | null>(null);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [cargandoLocal, setCargandoLocal] = useState(true);
  const [cargandoTurnos, setCargandoTurnos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dias = useMemo(() => proximosDias(7), []);
  const [fecha, setFecha] = useState(dias[0].fecha);

  const [canchaId, setCanchaId] = useState(canchaPreferidaId);

  const cancha = local?.canchas.find((c) => c.id === canchaId) ?? local?.canchas[0];
  // Superficie y medidas; con nombre propio se añade el deporte, que ya no va en el nombre.
  const detalleCancha = cancha
    ? [
        cancha.nombre ? DEPORTE_LABEL[cancha.tipoDeporte] : null,
        cancha.superficie ? SUPERFICIE_LABEL[cancha.superficie] : null,
        cancha.dimensiones,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  useEffect(() => {
    setCargandoLocal(true);
    api
      .obtenerLocal(localId)
      .then(setLocal)
      .catch((err: Error) => setError(err.message))
      .finally(() => setCargandoLocal(false));
  }, [localId]);

  useEffect(() => {
    if (!cancha) return;
    // Si se cambia de cancha o fecha antes de que responda, la respuesta vieja se descarta.
    let vigente = true;
    setTurnos([]);
    setCargandoTurnos(true);
    api
      .listarTurnos(cancha.id, fecha)
      .then((lista) => vigente && setTurnos(lista))
      .catch((err: Error) => vigente && setError(err.message))
      .finally(() => vigente && setCargandoTurnos(false));
    return () => {
      vigente = false;
    };
  }, [cancha?.id, fecha]);

  if (cargandoLocal) {
    return (
      <View className="flex-1 items-center justify-center p-4">
        <ActivityIndicator color="#22c55e" />
      </View>
    );
  }

  if (error || !local) {
    return (
      <View className="flex-1 items-center justify-center p-4">
        <Text className="text-slate-600">{error ?? 'Local no encontrado'}</Text>
        <Pressable accessibilityRole="button" onPress={onVolver} className="min-h-12 justify-center">
          <Text className="mt-3 font-medium text-brand-dark">Volver al mapa</Text>
        </Pressable>
      </View>
    );
  }

  function elegirTurno(turno: Turno) {
    if (!local || !cancha) return;
    const esNocturno = turno.horaInicio >= '18:00';
    const diaElegido = dias.find((d) => d.fecha === fecha);
    onSeleccionarTurno(turno.id, {
      localNombre: local.nombre,
      direccionTexto: local.direccionTexto,
      canchaNombre: cancha.canchaNombre,
      canchaId: cancha.id,
      fecha,
      fechaLabel: diaElegido ? `${diaElegido.dow} ${diaElegido.num}` : fecha,
      horaInicio: turno.horaInicio,
      duracionMinutos: turno.duracionMinutos,
      tarifa: Number(esNocturno ? cancha.tarifaNocturna : cancha.tarifaDiurna),
      esNocturno,
    });
  }

  return (
    <ScrollView className="flex-1">
      <Pressable accessibilityRole="button" onPress={onVolver} className="min-h-12 justify-center px-4 pt-1">
        <Text className="font-medium text-brand-dark">← Volver al mapa</Text>
      </Pressable>

      {local.fotos.length > 0 ? (
        <ScrollView horizontal className="mt-3 grow-0 px-4" showsHorizontalScrollIndicator={false}>
          {local.fotos.map((foto) => (
            <Image
              key={foto.id}
              source={{ uri: foto.url }}
              className="mr-2 h-40 w-64 rounded-2xl bg-slate-100"
              resizeMode="cover"
            />
          ))}
        </ScrollView>
      ) : (
        <View className="mx-4 mt-3 h-40 items-center justify-center rounded-3xl bg-surface-dark">
          <MaterialCommunityIcons
            name={ICONO_DEPORTE[cancha?.tipoDeporte ?? 'futbol_5']}
            size={72}
            color="#22c55e"
          />
        </View>
      )}

      <View className="px-4">
        <Text className="mt-3 text-xl font-bold text-slate-900">{local.nombre}</Text>
        <Text className="text-slate-600">{local.direccionTexto}</Text>

        <View className="mt-3 flex-row flex-wrap gap-2">
          {enlacesDeContacto(local).map((enlace) => (
            <Pressable
              key={enlace.etiqueta}
              accessibilityRole="link"
              accessibilityLabel={enlace.etiqueta}
              onPress={() => Linking.openURL(enlace.url)}
              className="h-12 flex-row items-center gap-1.5 rounded-2xl border border-slate-200 px-3"
            >
              <Text>{enlace.icono}</Text>
              <Text className="text-xs font-bold text-slate-700">{enlace.etiqueta}</Text>
            </Pressable>
          ))}
        </View>

        {local.servicios.length > 0 && (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {local.servicios.map((s) => (
              <Text
                key={s}
                className="rounded-lg bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand-dark"
              >
                {SERVICIO_LABEL[s] ?? s}
              </Text>
            ))}
          </View>
        )}

        {local.canchas.length === 0 && (
          <Text className="mt-5 pb-6 text-slate-600">
            Este local todavía no tiene canchas para reservar.
          </Text>
        )}

        {local.canchas.length > 1 && (
          <>
            <Text className="mt-5 text-base font-bold text-slate-900">Elige cancha</Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {local.canchas.map((c) => {
                const on = c.id === cancha?.id;
                return (
                  <Pressable
                    key={c.id}
                    accessibilityRole="button"
                    accessibilityLabel={c.canchaNombre}
                    accessibilityState={{ selected: on }}
                    onPress={() => setCanchaId(c.id)}
                    className={`h-12 justify-center rounded-2xl px-4 ${on ? 'bg-brand' : 'bg-surface-light'}`}
                  >
                    <Text className={`text-sm font-bold ${on ? 'text-surface-dark' : 'text-slate-600'}`}>
                      {c.canchaNombre}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {detalleCancha !== '' && <Text className="mt-2 text-sm text-slate-600">{detalleCancha}</Text>}

        {cancha && (
          <>
            <Text className="mt-5 text-base font-bold text-slate-900">Elige fecha</Text>
            <ScrollView horizontal className="mt-2 grow-0" showsHorizontalScrollIndicator={false}>
              {dias.map((dia) => {
                const on = dia.fecha === fecha;
                return (
                  <Pressable
                    key={dia.fecha}
                    accessibilityRole="button"
                    accessibilityLabel={`${dia.dow} ${dia.num}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setFecha(dia.fecha)}
                    className={`mr-2 items-center rounded-2xl px-4 py-2.5 ${on ? 'bg-surface-dark' : 'bg-surface-light'}`}
                  >
                    <Text className={`text-[10px] font-bold uppercase ${on ? 'text-white/70' : 'text-slate-500'}`}>
                      {dia.dow}
                    </Text>
                    <Text className={`text-base font-extrabold ${on ? 'text-white' : 'text-slate-900'}`}>
                      {dia.num}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text className="mt-5 text-base font-bold text-slate-900">
              {`Turnos disponibles · ${cancha.canchaNombre}`}
            </Text>
          </>
        )}
      </View>

      {!cancha ? null : cargandoTurnos ? (
        <ActivityIndicator className="mt-4" color="#22c55e" />
      ) : (
        <FlatList
          className="mt-2 px-4"
          data={turnos.filter((t) => t.estado === 'disponible' && !turnoYaPaso(fecha, t.horaInicio))}
          keyExtractor={(t) => t.id}
          scrollEnabled={false}
          renderItem={({ item }) => {
            const esNocturno = item.horaInicio >= '18:00';
            const tarifa = Number(esNocturno ? cancha?.tarifaNocturna : cancha?.tarifaDiurna) || 0;
            return (
              <Pressable
                accessibilityRole="button"
                className="mb-2 min-h-12 flex-row items-center justify-between rounded-2xl bg-surface-light px-4 py-3"
                onPress={() => elegirTurno(item)}
              >
                <Text className="font-bold text-slate-900">
                  {item.horaInicio} ({item.duracionMinutos} min)
                </Text>
                <Text className="font-extrabold text-brand-dark">
                  {esNocturno ? '💡 ' : ''}${tarifa.toLocaleString('es-CO')}
                </Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <Text className="mt-2 pb-6 text-slate-600">No hay turnos disponibles este día.</Text>
          }
        />
      )}
    </ScrollView>
  );
}
