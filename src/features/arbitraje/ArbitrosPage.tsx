import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../shared/components/Toast/ToastProvider';
import { formatFechaPartido } from '../../shared/utils/fechaPartido';
import { PARTIDO_URL } from '../perfil/appsUrls';
import { anotarme, bajarme, getMiArbitraje, postularme, retirarPostulacion, type MiArbitraje, type OrganizacionParaArbitrar, type PartidoArbitrado } from './arbitrajeService';

const BTN_PRI = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50';
const BTN_SEC = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const TARJETA = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-6';
/** Puestos que cargan algo en Overtime Partido. El juez de línea no carga nada. */
const CARGAN = ['arbitro', 'arbitro_segundo', 'cronometrista', 'planillero', 'mesa'];
const HISTORIAL_CORTO = 5;

const titulo = (p: PartidoArbitrado) => `${p.local ?? 'Por definir'} vs ${p.visitante ?? 'Por definir'}`;
const detalle = (p: PartidoArbitrado) => [p.fechaConfirmada ? formatFechaPartido(p.fecha) : 'Fecha a confirmar', p.sede, p.cancha, p.competencia].filter(Boolean).join(' · ');
const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const ArbitrosPage = () => {
  const { addToast } = useToast();
  const [datos, setDatos] = useState<MiArbitraje | null>(null);
  const [error, setError] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [todoElHistorial, setTodoElHistorial] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setDatos(await getMiArbitraje());
      setError(false);
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const hacer = async (accion: () => Promise<unknown>, listo: string, message?: string) => {
    setOcupado(true);
    try {
      await accion();
      addToast({ type: 'success', title: listo, message });
    } catch (e) {
      addToast({ type: 'error', title: 'No se pudo', message: (e as Error)?.message || 'Probá de nuevo.' });
    } finally {
      // También si falló: otra persona pudo haber tomado el lugar.
      await cargar();
      setOcupado(false);
    }
  };

  // Sin buscar se ven las que ya tienen algo que ver con la persona, no el listado entero.
  const organizaciones = useMemo(() => {
    const todas = datos?.organizaciones ?? [];
    const q = sinAcentos(busqueda.trim());
    if (q) return todas.filter((o) => sinAcentos(o.nombre).includes(q)).slice(0, 10);
    const propias = todas.filter((o) => o.cercana || o.estado === 'arbitro' || o.estado === 'postulado');
    return propias.length ? propias : todas.slice(0, 5);
  }, [datos, busqueda]);

  if (error && !datos) {
    return (
      <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        No pudimos cargar tu arbitraje. <button type="button" onClick={() => void cargar()} className="font-semibold underline">Reintentar</button>
      </p>
    );
  }
  if (!datos) return <p role="status" className="text-sm text-slate-600">Cargando…</p>;

  const { proximos, delEquipo, arbitraje } = datos;
  const historial = todoElHistorial ? arbitraje.partidos : arbitraje.partidos.slice(0, HISTORIAL_CORTO);

  const accionDe = (o: OrganizacionParaArbitrar) => {
    if (o.estado === 'arbitro') return <span className="text-sm font-semibold text-emerald-800">Ya sos árbitro</span>;
    if (o.estado === 'otro') return <span className="text-sm text-slate-600">Ya sos parte del staff</span>;
    if (o.estado === 'postulado') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-600">Esperando respuesta</span>
          <button type="button" className={BTN_SEC} disabled={ocupado} aria-label={`Retirar el pedido a ${o.nombre}`} onClick={() => void hacer(() => retirarPostulacion(o._id), 'Pedido retirado')}>Retirar</button>
        </div>
      );
    }
    return (
      <button type="button" className={BTN_PRI} disabled={ocupado} aria-label={`Ofrecerme en ${o.nombre}`} onClick={() => void hacer(() => postularme(o._id), 'Pedido enviado', 'Te avisamos cuando la organización conteste.')}>
        Ofrecerme
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Árbitros</h1>
        <p className="text-sm text-slate-600">Los partidos que arbitrás, y dónde ofrecerte.</p>
      </header>

      <section className={TARJETA} aria-labelledby="titulo-proximos">
        <h2 id="titulo-proximos" className="text-lg font-semibold text-slate-900">Tus próximos partidos</h2>
        {proximos.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">Todavía no te asignaron ninguno.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {proximos.map(({ partido, puestos }) => (
              <li key={partido._id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 text-sm">
                  <p className="break-words font-semibold text-slate-900">{titulo(partido)}</p>
                  <p className="text-slate-600">{detalle(partido)}</p>
                  <p className="text-slate-700">{puestos.map((p) => `${p.puesto}${p.equipo ? ` (por ${p.equipo})` : ''}`).join(' · ')}</p>
                </div>
                {puestos.some((p) => CARGAN.includes(p.rol)) && (
                  <a href={PARTIDO_URL} target="_blank" rel="noopener noreferrer" className={`${BTN_SEC} shrink-0`}>Abrir Overtime Partido</a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {delEquipo.length > 0 && (
        <section className={TARJETA} aria-labelledby="titulo-equipo">
          <h2 id="titulo-equipo" className="text-lg font-semibold text-slate-900">Le toca arbitrar a tu equipo</h2>
          <p className="text-sm text-slate-600">Anotate en un lugar libre. Tu cuerpo técnico también puede elegir quién va.</p>
          <ul className="mt-2 divide-y divide-slate-100">
            {delEquipo.map((d) => (
              <li key={d._id} className="space-y-3 py-3 text-sm">
                <div>
                  <p className="break-words font-semibold text-slate-900">{titulo(d.partido)}</p>
                  <p className="text-slate-600">{detalle(d.partido)} · Va {d.equipo.nombre}</p>
                </div>
                <ul className="space-y-2">
                  {d.puestos.map((p) => {
                    const libres = p.cantidad - p.personas.length;
                    return (
                      <li key={p.rol} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                        <p className="min-w-0 text-slate-800">
                          <span className="font-semibold">{p.puesto}</span> ({p.personas.length} de {p.cantidad})
                          {p.personas.length > 0 && <span className="text-slate-600"> · {p.personas.map((x) => x.nombre).join(', ')}</span>}
                        </p>
                        {d.yo === p.rol ? (
                          <button type="button" className={BTN_SEC} disabled={ocupado} aria-label={`Bajarme de ${titulo(d.partido)}`} onClick={() => void hacer(() => bajarme(d._id), 'Te bajaste', 'Le avisamos a tu cuerpo técnico.')}>Bajarme</button>
                        ) : !d.yo && libres > 0 ? (
                          <button type="button" className={BTN_PRI} disabled={ocupado} aria-label={`Voy de ${p.puesto} a ${titulo(d.partido)}`} onClick={() => void hacer(() => anotarme(d._id, p.rol), 'Listo, vas vos')}>Voy yo</button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={TARJETA} aria-labelledby="titulo-ofrecerte">
        <h2 id="titulo-ofrecerte" className="text-lg font-semibold text-slate-900">Ofrecete para arbitrar</h2>
        <p className="text-sm text-slate-600">Si la organización te suma, te puede elegir para sus partidos.</p>
        <label className="mt-3 block text-sm font-medium text-slate-700">
          Buscar organización
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-base text-slate-900 sm:text-sm" />
        </label>
        <ul className="mt-2 divide-y divide-slate-100">
          {organizaciones.map((o) => (
            <li key={o._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <p className="min-w-0 break-words text-sm font-semibold text-slate-900">
                {o.nombre}{o.cercana && <span className="font-normal text-slate-600"> · Juega tu equipo</span>}
              </p>
              {accionDe(o)}
            </li>
          ))}
        </ul>
        {organizaciones.length === 0 && <p className="py-2 text-sm text-slate-600">No encontramos ninguna con ese nombre.</p>}
      </section>

      {arbitraje.partidos.length > 0 && (
        <section className={TARJETA} aria-labelledby="titulo-historial">
          <h2 id="titulo-historial" className="text-lg font-semibold text-slate-900">Lo que ya arbitraste</h2>
          <p className="text-sm text-slate-600">{arbitraje.puestos.map((p) => `${p.puesto}: ${p.cantidad}`).join(' · ')}</p>
          <ul className="mt-2 divide-y divide-slate-100">
            {historial.map(({ partido: p, puestos }) => (
              <li key={p.id} className="py-3 text-sm">
                <p className="break-words font-semibold text-slate-900">{p.equipoLocal?.nombre ?? 'Local'} {p.marcadorLocal ?? 0} - {p.marcadorVisitante ?? 0} {p.equipoVisitante?.nombre ?? 'Visitante'}</p>
                <p className="text-slate-600">{[formatFechaPartido(p.fecha), p.competencia?.nombre, puestos.join(', ')].filter(Boolean).join(' · ')}</p>
              </li>
            ))}
          </ul>
          {arbitraje.partidos.length > HISTORIAL_CORTO && (
            <button type="button" className={BTN_SEC} onClick={() => setTodoElHistorial((v) => !v)}>{todoElHistorial ? 'Ver menos' : `Ver los ${arbitraje.partidos.length}`}</button>
          )}
        </section>
      )}
    </div>
  );
};

export default ArbitrosPage;
