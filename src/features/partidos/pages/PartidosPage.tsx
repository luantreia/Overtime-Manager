import { useCallback, useEffect, useState } from 'react';
import PartidoCard from '../../../shared/components/PartidoCard/PartidoCard';
import { Select } from '../../../shared/components/ui';
import { useJugador } from '../../../app/providers/JugadorContext';
import { useEquipo } from '../../../app/providers/EquipoContext';
import { getPartidos, type PartidoMapeado } from '../services/partidoService';
import ModalInformacionPartido from '../components/modals/ModalInformacionPartido';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import { DocumentTextIcon } from '@heroicons/react/24/outline';

// Inicio del día de hoy en hora local, para comparar con el instante real de cada partido.
const inicioDeHoy = (): Date => {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return hoy;
};

const inicioDelDia = (fecha: Date): Date => {
  const copia = new Date(fecha);
  copia.setHours(0, 0, 0, 0);
  return copia;
};

const TODOS_LOS_EQUIPOS = '__todos__';

const PartidosPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const {
    equipos,
    equipoSeleccionado,
    seleccionarEquipo,
    loading: cargandoEquipos,
    error: errorEquipos,
    recargarEquipos,
  } = useEquipo();
  const { addToast } = useToast();
  const [verTodos, setVerTodos] = useState(false);
  const [proximos, setProximos] = useState<PartidoMapeado[]>([]);
  const [recientes, setRecientes] = useState<PartidoMapeado[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [infoModalAbierto, setInfoModalAbierto] = useState(false);
  const [partidoInfoId, setPartidoInfoId] = useState<string | null>(null);

  // "Todos mis equipos" sólo existe con 2 o más equipos.
  const jugadorId = jugadorSeleccionado?.id;
  const modoTodos = equipos.length >= 2 && verTodos;
  const idsConsulta = modoTodos
    ? equipos.map((e) => e.id)
    : equipoSeleccionado
      ? [equipoSeleccionado.id]
      : [];
  // Clave estable para el effect (evita refetch por cambios de referencia del array).
  const claveConsulta = idsConsulta.join(',');

  const refreshPartidos = useCallback(async () => {
    const ids = claveConsulta ? claveConsulta.split(',') : [];
    try {
      setLoading(true);
      setErrorCarga(null);

      const listas = await Promise.all(ids.map((equipoId) => getPartidos({ equipoId })));

      // Un partido puede aparecer en dos equipos del jugador: se muestra una sola vez.
      const partidosMap = new Map<string, PartidoMapeado>();
      listas.flat().forEach((p) => {
        if (!partidosMap.has(p.id)) partidosMap.set(p.id, p);
      });

      const hoy = inicioDeHoy();
      const futuros: PartidoMapeado[] = [];
      const pasados: PartidoMapeado[] = [];

      partidosMap.forEach((partido) => {
        const instante = new Date(partido.fechaISO);
        // Fecha inválida: se muestra en próximos para no esconderlo.
        if (Number.isNaN(instante.getTime())) {
          futuros.push(partido);
          return;
        }
        if (inicioDelDia(instante).getTime() >= hoy.getTime()) {
          futuros.push(partido);
        } else {
          pasados.push(partido);
        }
      });

      const tiempo = (p: PartidoMapeado) => new Date(p.fechaISO).getTime();
      futuros.sort((a, b) => tiempo(a) - tiempo(b));
      pasados.sort((a, b) => tiempo(b) - tiempo(a));

      setProximos(futuros);
      setRecientes(pasados);
    } catch (error) {
      console.error(error);
      setProximos([]);
      setRecientes([]);
      setErrorCarga('No pudimos cargar los partidos del jugador.');
      addToast({ type: 'error', title: 'Error', message: 'No pudimos cargar los partidos del jugador.' });
    } finally {
      setLoading(false);
    }
  }, [claveConsulta, addToast]);

  useEffect(() => {
    if (!jugadorId) {
      setProximos([]);
      setRecientes([]);
      setErrorCarga(null);
      return;
    }
    // Mientras cambian los equipos del jugador no mostramos partidos de la consulta anterior.
    if (cargandoEquipos) {
      setProximos([]);
      setRecientes([]);
      return;
    }
    void refreshPartidos();
  }, [jugadorId, cargandoEquipos, refreshPartidos]);

  const handleAbrirInformacion = (partidoId: string) => {
    setPartidoInfoId(partidoId);
    setInfoModalAbierto(true);
  };

  const handleCerrarInformacion = () => {
    setInfoModalAbierto(false);
    setPartidoInfoId(null);
  };

  const handleCambiarEquipo = (valor: string) => {
    if (valor === TODOS_LOS_EQUIPOS) {
      setVerTodos(true);
      return;
    }
    setVerTodos(false);
    seleccionarEquipo(valor);
  };

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Seleccioná un jugador</h1>
        <p className="mt-2 text-sm text-slate-500">
          Elegí un jugador para revisar sus partidos.
        </p>
      </div>
    );
  }

  const botonDatos = (partidoId: string, nombre?: string) => (
    <button
      type="button"
      onClick={() => handleAbrirInformacion(partidoId)}
      aria-label={nombre ? `Ver datos del partido contra ${nombre}` : 'Ver datos del partido'}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
    >
      <DocumentTextIcon className="h-3.5 w-3.5" aria-hidden="true" />
      Datos
    </button>
  );

  const estadoVacio = (texto: string) => (
    <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">{texto}</p>
  );

  const estadoError = (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-6 text-sm text-rose-700" role="alert">
      <p>{errorCarga}</p>
      <button
        type="button"
        onClick={() => void refreshPartidos()}
        className="mt-3 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
      >
        Reintentar
      </button>
    </div>
  );

  const sinEquipos = !cargandoEquipos && !errorEquipos && equipos.length === 0;

  const selectorEquipo = equipos.length >= 2 ? (
    <Select
      id="partidos-equipo"
      label="Equipo"
      value={modoTodos ? TODOS_LOS_EQUIPOS : equipoSeleccionado?.id ?? ''}
      onChange={(e) => handleCambiarEquipo(e.target.value)}
      options={[
        { value: TODOS_LOS_EQUIPOS, label: 'Todos mis equipos' },
        ...equipos.map((e) => ({ value: e.id, label: e.nombre })),
      ]}
    />
  ) : null;

  const contenidoListas = errorEquipos ? (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-6 text-sm text-rose-700" role="alert">
      <p>No pudimos cargar los equipos del jugador.</p>
      <button
        type="button"
        onClick={recargarEquipos}
        className="mt-3 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
      >
        Reintentar
      </button>
    </div>
  ) : sinEquipos ? (
    estadoVacio('Este jugador todavía no está en ningún equipo. Pedile a tu DT que te agregue al plantel.')
  ) : (
    <section className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Próximos partidos</h2>
          <span className="text-xs uppercase tracking-wide text-muted">En agenda</span>
        </header>
        {loading || cargandoEquipos ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : errorCarga ? (
          estadoError
        ) : proximos.length ? (
          <div className="space-y-4">
            {proximos.map((partido) => (
              <PartidoCard key={partido.id} partido={partido} actions={botonDatos(partido.id, partido.rival)} />
            ))}
          </div>
        ) : (
          estadoVacio('No hay partidos pendientes.')
        )}
      </div>

      <div className="space-y-4">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Resultados recientes</h2>
          <span className="text-xs uppercase tracking-wide text-muted">Hasta 10 más recientes</span>
        </header>
        {loading || cargandoEquipos ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : errorCarga ? (
          estadoError
        ) : recientes.length ? (
          <div className="space-y-4">
            {recientes.slice(0, 10).map((partido) => (
              <PartidoCard
                key={partido.id}
                partido={partido}
                variante="resultado"
                actions={botonDatos(partido.id, partido.rival)}
              />
            ))}
          </div>
        ) : (
          estadoVacio('No hay resultados registrados.')
        )}
      </div>
    </section>
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Partidos</h1>
        <p className="text-sm text-slate-500">Partidos de {jugadorSeleccionado.nombre}</p>
        {selectorEquipo}
      </header>

      <ModalInformacionPartido
        partidoId={partidoInfoId}
        isOpen={infoModalAbierto && Boolean(partidoInfoId)}
        onClose={handleCerrarInformacion}
      />

      {contenidoListas}
    </div>
  );
};

export default PartidosPage;
