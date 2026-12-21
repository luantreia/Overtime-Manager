import { useEffect, useState } from 'react';
import { cargarTablaActual, type FilaTabla, type TablaActual } from '../services/fasesService';

type Props = {
  temporadaId: string;
  equipoId: string;
  /** Título de la temporada, para que la sección se entienda sola. */
  temporadaNombre: string;
};

const etiquetaEstado = (estado: string) =>
  estado === 'en_curso' ? 'En curso' : estado === 'finalizada' ? 'Finalizada' : estado === 'programada' ? 'Programada' : estado;

/** Agrupa filas por grupo, poniendo primero el grupo del equipo del jugador. Sin grupos → una sola lista. */
const agruparFilas = (filas: FilaTabla[], miEquipoId: string) => {
  const mapa = new Map<string, FilaTabla[]>();
  for (const fila of filas) {
    const clave = fila.grupo ?? '';
    const lista = mapa.get(clave) ?? [];
    lista.push(fila);
    mapa.set(clave, lista);
  }
  const grupoDelEquipo = filas.find((f) => f.equipo?._id === miEquipoId)?.grupo ?? '';
  return [...mapa.entries()]
    .map(([grupo, lista]) => ({ grupo, filas: lista, esMio: grupo === grupoDelEquipo }))
    .sort((a, b) => Number(b.esMio) - Number(a.esMio) || a.grupo.localeCompare(b.grupo));
};

const TablaGrupo = ({ filas, miEquipoId }: { filas: FilaTabla[]; miEquipoId: string }) => (
  // Scroll horizontal en móvil: las columnas mínimas (pos, equipo, PJ, PG, Pts) quedan a la vista.
  <div className="w-full min-w-0 max-w-full overflow-x-auto">
    <table className="min-w-full text-xs sm:text-sm">
      <caption className="sr-only">Tabla de posiciones</caption>
      <thead>
        <tr className="border-b border-slate-200 text-left text-slate-500">
          <th scope="col" className="sticky left-0 z-10 w-10 bg-white px-2 py-2 font-medium">Pos</th>
          <th scope="col" className="sticky left-10 z-10 bg-white px-2 py-2 font-medium">Equipo</th>
          <th scope="col" className="px-2 py-2 text-right font-medium">PJ</th>
          <th scope="col" className="px-2 py-2 text-right font-medium">PG</th>
          <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">PE</th>
          <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">PP</th>
          <th scope="col" className="px-2 py-2 text-right font-medium">Pts</th>
          <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">Dif</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((fila) => {
          const soyEquipo = fila.equipo?._id === miEquipoId;
          const fondo = soyEquipo ? 'bg-brand-50 font-semibold text-brand-900' : 'text-slate-700';
          return (
            <tr key={fila._id} className={`border-b border-slate-100 ${fondo}`} aria-current={soyEquipo ? 'true' : undefined}>
              <td className={`sticky left-0 z-0 w-10 px-2 py-2 tabular-nums ${soyEquipo ? 'bg-brand-50' : 'bg-white'}`}>
                {fila.posicion ?? '—'}
              </td>
              <td className={`sticky left-10 z-0 max-w-[9rem] truncate px-2 py-2 sm:max-w-none ${soyEquipo ? 'bg-brand-50' : 'bg-white'}`}>
                {fila.equipo?.nombre ?? 'Equipo'}
                {soyEquipo && <span className="ml-2 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">Tu equipo</span>}
              </td>
              <td className="px-2 py-2 text-right tabular-nums">{fila.partidosJugados}</td>
              <td className="px-2 py-2 text-right tabular-nums">{fila.partidosGanados}</td>
              <td className="hidden px-2 py-2 text-right tabular-nums sm:table-cell">{fila.partidosEmpatados}</td>
              <td className="hidden px-2 py-2 text-right tabular-nums sm:table-cell">{fila.partidosPerdidos}</td>
              <td className="px-2 py-2 text-right font-semibold tabular-nums">{fila.puntos}</td>
              <td className="hidden px-2 py-2 text-right tabular-nums sm:table-cell">{fila.diferenciaPuntos > 0 ? `+${fila.diferenciaPuntos}` : fila.diferenciaPuntos}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

/** Tabla de la fase actual del equipo dentro de una temporada del jugador. Solo lectura. */
const TablaPosicionesFase = ({ temporadaId, equipoId, temporadaNombre }: Props) => {
  const [datos, setDatos] = useState<TablaActual | null>(null);
  const [sinTabla, setSinTabla] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    let cancelado = false;
    const cargar = async () => {
      try {
        setCargando(true);
        setError(false);
        const actual = await cargarTablaActual(temporadaId, equipoId);
        if (cancelado) return;
        setDatos(actual);
        setSinTabla(actual === null);
      } catch (err) {
        console.error(err);
        if (cancelado) return;
        setDatos(null);
        setError(true);
      } finally {
        if (!cancelado) setCargando(false);
      }
    };
    void cargar();
    return () => {
      cancelado = true;
    };
  }, [temporadaId, equipoId, reintento]);

  return (
    <section aria-labelledby={`tabla-${temporadaId}-${equipoId}`} className="min-w-0 max-w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-6">
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`tabla-${temporadaId}-${equipoId}`} className="text-base font-semibold text-slate-900">
          Posiciones · {temporadaNombre}
        </h3>
        {datos && (
          <p className="text-xs text-slate-500">
            {datos.fase.nombre} · {etiquetaEstado(datos.fase.estado)}
            {!datos.calculada && ' · Tabla provisoria'}
          </p>
        )}
      </header>

      {cargando ? (
        <div className="space-y-2" aria-busy="true" role="status">
          <p className="sr-only">Cargando tabla…</p>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse rounded bg-slate-200" />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <p>No pudimos cargar la tabla de posiciones.</p>
          <button
            type="button"
            onClick={() => setReintento((n) => n + 1)}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-sm font-semibold text-rose-800 hover:bg-rose-100"
          >
            Reintentar
          </button>
        </div>
      ) : sinTabla || !datos ? (
        <p className="rounded-lg border border-dashed border-slate-200 px-4 py-4 text-sm text-slate-500">
          Tu equipo todavía no está en una fase con tabla de posiciones.
        </p>
      ) : (
        <div className="space-y-3">
          {agruparFilas(datos.filas, datos.miEquipoId).map(({ grupo, filas, esMio }) =>
            grupo === '' ? (
              <TablaGrupo key="unico" filas={filas} miEquipoId={datos.miEquipoId} />
            ) : (
              <details key={grupo} open={esMio} className="rounded-lg border border-slate-200">
                <summary className="block min-h-11 cursor-pointer select-none px-3 py-3 text-sm font-semibold text-slate-800">
                  Grupo {grupo}
                  {esMio && <span className="ml-2 text-xs font-normal text-brand-700">(tu equipo)</span>}
                </summary>
                <TablaGrupo filas={filas} miEquipoId={datos.miEquipoId} />
              </details>
            ),
          )}
        </div>
      )}
    </section>
  );
};

export default TablaPosicionesFase;
