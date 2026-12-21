import { useEffect, useMemo, useState } from 'react';
import { useJugador } from '../../../app/providers/JugadorContext';
import { getResumenEstadisticasJugador } from '../services/estadisticasService';
import EstadisticaCard from '../../../shared/components/EstadisticaCard';
import { formatDate } from '../../../shared/utils/formatDate';
import { formatNumber } from '../../../shared/utils/formatNumber';
import { ArrowTrendingUpIcon, ChartBarIcon, ShieldCheckIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import ModalSolicitudEstadisticas from '../components/ModalSolicitudEstadisticas';
import SeccionMisNumeros from '../components/SeccionMisNumeros';
import { DataTable } from 'overtime-kit';

interface ResumenJugador {
  partidosJugados?: number;
  totales?: { throws?: number; hits?: number; outs?: number; catches?: number };
  estadisticasPorPartido?: any[];
}

const EstadisticasPage = () => {
  const { jugadorSeleccionado } = useJugador();
  const jugadorId = jugadorSeleccionado?.id;
  const [resumen, setResumen] = useState<ResumenJugador | null>(null);
  const [estadisticasPorPartido, setEstadisticasPorPartido] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [modalAbierto, setModalAbierto] = useState(false);

  useEffect(() => {
    // Al cambiar de jugador (o reintentar) no se muestran datos del anterior.
    setResumen(null);
    setEstadisticasPorPartido([]);
    setError(false);
    if (!jugadorId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    getResumenEstadisticasJugador(jugadorId)
      .then((datos: ResumenJugador) => {
        if (cancelled) return;
        setResumen(datos);
        setEstadisticasPorPartido(datos?.estadisticasPorPartido ?? []);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [jugadorId, reintento]);

  // Solo campos que el backend realmente devuelve (partidosJugados y totales).
  const cards = useMemo(() => {
    if (!resumen) return [];
    return [
      {
        titulo: 'Partidos jugados',
        valor: formatNumber(resumen.partidosJugados ?? 0),
        descripcion: 'Partidos con estadísticas registradas.',
        icono: <ShieldCheckIcon className="h-6 w-6" />,
        tono: 'emerald' as const,
      },
      {
        titulo: 'Hits',
        valor: formatNumber(resumen.totales?.hits ?? 0),
        descripcion: 'Total acumulado.',
        icono: <ChartBarIcon className="h-6 w-6" />,
        tono: 'brand' as const,
      },
      {
        titulo: 'Catches',
        valor: formatNumber(resumen.totales?.catches ?? 0),
        descripcion: 'Total acumulado.',
        icono: <ArrowTrendingUpIcon className="h-6 w-6" />,
        tono: 'amber' as const,
      },
    ];
  }, [resumen]);

  if (!jugadorSeleccionado) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Seleccioná un jugador</h1>
        <p className="mt-2 text-sm text-slate-500">Elegí un jugador para ver sus estadísticas.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">Estadísticas de {jugadorSeleccionado?.nombre ?? 'jugador'}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">Resumen de rendimiento y métricas del jugador seleccionado.</p>
          <button
            type="button"
            onClick={() => setModalAbierto(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <PencilSquareIcon className="h-4 w-4" />
            Solicitar registro
          </button>
        </div>
      </header>

      {loading ? (
        <p role="status" className="text-sm text-slate-500">Cargando estadísticas…</p>
      ) : null}

      {error ? (
        <section role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-6 text-sm text-rose-800">
          <p>No pudimos cargar las estadísticas de este jugador.</p>
          <button
            type="button"
            onClick={() => setReintento((n) => n + 1)}
            className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
          >
            Reintentar
          </button>
        </section>
      ) : cards.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <EstadisticaCard key={card.titulo} {...card} />
          ))}
        </section>
      ) : !loading ? (
        <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8 text-center text-sm text-slate-500">
          Todavía no hay métricas generales para este jugador.
        </section>
      ) : null}

      {jugadorId ? <SeccionMisNumeros jugadorId={jugadorId} /> : null}

      <section className="grid gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <header className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Estadísticas por partido</h2>
            <p className="text-sm text-slate-500">Detalle de métricas por encuentro donde el jugador registró estadísticas.</p>
          </header>
          <DataTable
            caption="Estadísticas por partido"
            data={estadisticasPorPartido}
            rowKey={(p) => p._id}
            empty="Sin registros de estadísticas para este jugador."
            mobile="scroll"
            columns={[
              { id: 'fecha', header: 'Fecha', sortValue: (p) => (p.fecha ? new Date(p.fecha) : null), cell: (p) => formatDate(p.fecha) },
              { id: 'partido', header: 'Partido', sortValue: (p) => p.nombrePartido, cell: (p) => p.nombrePartido || 'Partido' },
              {
                id: 'fuente',
                header: 'Fuente',
                sortValue: (p) => p.fuente ?? '',
                // Etiqueta por partido, no una sección aparte: ver decisión de producto de una sola superficie.
                cell: (p) =>
                  p.fuente === 'planilla' ? 'Planilla del equipo' : p.fuente === 'oficial' ? 'Oficial' : '—',
              },
              { id: 'throws', header: 'Throws', align: 'right', sortValue: (p) => p.throws ?? 0, cell: (p) => p.throws ?? 0 },
              { id: 'hits', header: 'Hits', align: 'right', sortValue: (p) => p.hits ?? 0, cell: (p) => p.hits ?? 0 },
              { id: 'outs', header: 'Outs', align: 'right', sortValue: (p) => p.outs ?? 0, cell: (p) => p.outs ?? 0 },
              { id: 'catches', header: 'Catches', align: 'right', sortValue: (p) => p.catches ?? 0, cell: (p) => p.catches ?? 0 },
            ]}
          />
        </div>
      </section>

      <ModalSolicitudEstadisticas
        isOpen={modalAbierto}
        jugadorId={jugadorId || ''}
        jugadorNombre={jugadorSeleccionado?.nombre}
        onClose={() => setModalAbierto(false)}
      />
    </div>
  );
};

export default EstadisticasPage;
