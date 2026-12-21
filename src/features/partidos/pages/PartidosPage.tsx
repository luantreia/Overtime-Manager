import { useCallback, useEffect, useState } from 'react';
import PartidoCard from '../../../shared/components/PartidoCard/PartidoCard';
import { useJugador } from '../../../app/providers/JugadorContext';
import { getEquiposDelJugador } from '../../jugadores/services/jugadorEquipoService';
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

const PartidosPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const { addToast } = useToast();
  const [proximos, setProximos] = useState<PartidoMapeado[]>([]);
  const [recientes, setRecientes] = useState<PartidoMapeado[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [infoModalAbierto, setInfoModalAbierto] = useState(false);
  const [partidoInfoId, setPartidoInfoId] = useState<string | null>(null);

  const refreshPartidos = useCallback(async () => {
    const jugadorId = jugadorSeleccionado?.id;
    if (!jugadorId) return;
    try {
      setLoading(true);
      setErrorCarga(null);
      const equiposDelJugador = await getEquiposDelJugador(jugadorId);

      // Partidos de cada equipo del jugador, unidos sin duplicados.
      const listas = await Promise.all(
        equiposDelJugador.map((eq) => getPartidos({ equipoId: eq.id })),
      );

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
  }, [jugadorSeleccionado?.id, addToast]);

  useEffect(() => {
    const jugadorId = jugadorSeleccionado?.id;
    if (!jugadorId) {
      setProximos([]);
      setRecientes([]);
      setErrorCarga(null);
      return;
    }

    void refreshPartidos();
  }, [jugadorSeleccionado?.id, refreshPartidos]);

  const handleAbrirInformacion = (partidoId: string) => {
    setPartidoInfoId(partidoId);
    setInfoModalAbierto(true);
  };

  const handleCerrarInformacion = () => {
    setInfoModalAbierto(false);
    setPartidoInfoId(null);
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

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Partidos</h1>
        <p className="text-sm text-slate-500">Programación y resultados relacionados al jugador.</p>
      </header>

      <ModalInformacionPartido
        partidoId={partidoInfoId}
        isOpen={infoModalAbierto && Boolean(partidoInfoId)}
        onClose={handleCerrarInformacion}
      />

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <header className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Próximos partidos</h2>
            <span className="text-xs uppercase tracking-wide text-muted">En agenda</span>
          </header>
          {loading ? (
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
                <PartidoCard
                  key={partido.id}
                  partido={partido}
                  actions={botonDatos(partido.id, partido.rival)}
                />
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
          {loading ? (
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
    </div>
  );
};

export default PartidosPage;
