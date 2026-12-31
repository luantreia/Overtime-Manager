import { useState } from 'react';
import { useToast } from '../../shared/components/Toast/ToastProvider';
import { getRival, responderConvocatoria, type MiConvocatoria, type PartidoVisto, type Respuesta, type ResumenRival } from './convocatoriasService';

const LABEL: Record<Respuesta, string> = { voy: 'Va', no_voy: 'No va', sin_respuesta: 'Sin responder' };
const RESULTADO = { ganado: 'Ganó', perdido: 'Perdió', empate: 'Empató' };

const Partidos = ({ titulo, partidos }: { titulo: string; partidos: PartidoVisto[] }) =>
  partidos.length === 0 ? null : (
    <div>
      <p className="font-semibold text-slate-800">{titulo}</p>
      <ul>{partidos.map((p) => <li key={p.partidoId}>vs {p.contra}: {RESULTADO[p.resultado]} {p.aFavor}–{p.enContra}</li>)}</ul>
    </div>
  );

/** Un partido al que te citaron. Muestra quién más va, pero nunca los motivos de los demás. */
const ConvocatoriaCard = ({ convocatoria: c, onCambio }: { convocatoria: MiConvocatoria; onCambio: (c: MiConvocatoria) => void }) => {
  const { addToast } = useToast();
  const [motivo, setMotivo] = useState(c.motivo);
  const [guardando, setGuardando] = useState(false);
  const [rival, setRival] = useState<ResumenRival | null | undefined>(undefined);

  const responder = async (respuesta: Respuesta) => {
    setGuardando(true);
    const texto = respuesta === 'no_voy' ? motivo : '';
    try {
      await responderConvocatoria(c._id, c.jugadorId, respuesta, texto);
      onCambio({
        ...c,
        respuesta,
        motivo: texto,
        porStaff: false,
        convocados: c.convocados.map((j) => (j.jugadorId === c.jugadorId ? { ...j, respuesta } : j)),
      });
    } catch (e) {
      addToast({ type: 'error', message: e instanceof Error ? e.message : 'No pudimos guardar tu respuesta' });
    } finally {
      setGuardando(false);
    }
  };

  const verRival = async () => {
    try {
      setRival(await getRival(c._id));
    } catch (e) {
      addToast({ type: 'error', message: e instanceof Error ? e.message : 'No pudimos cargar el resumen' });
    }
  };

  const boton = (r: 'voy' | 'no_voy', texto: string, activo: string) => (
    <button
      type="button"
      aria-pressed={c.respuesta === r}
      disabled={guardando}
      onClick={() => void responder(c.respuesta === r ? 'sin_respuesta' : r)}
      className={`min-h-[48px] rounded-xl border text-sm font-semibold transition ${c.respuesta === r ? activo : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`}
    >
      {texto}
    </button>
  );

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{c.equipo.nombre} · {c.jugador}</p>
      <h3 className="mt-0.5 font-semibold text-slate-900">vs {c.rival ?? 'rival a confirmar'}</h3>
      <p className="mt-1 text-sm text-slate-600 first-letter:uppercase">
        {new Date(c.fecha).toLocaleString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
      </p>
      {c.lugar && <p className="text-sm text-slate-600">{c.lugar}</p>}
      {['cancelado', 'suspendido'].includes(c.estadoPartido) && <p className="mt-1 text-sm font-semibold text-rose-700">Partido {c.estadoPartido}</p>}
      {c.indicaciones && <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800">{c.indicaciones}</p>}

      {c.abierta ? (
        <>
          {c.respuestaPrevia && c.respuesta === 'sin_respuesta' && (
            <p className="mt-3 text-sm text-amber-900">Cambió la fecha. Antes habías dicho «{c.respuestaPrevia === 'voy' ? 'Voy' : 'No voy'}»: confirmá de nuevo.</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="¿Vas a este partido?">
            {boton('voy', 'Voy', 'border-emerald-600 bg-emerald-600 text-white')}
            {boton('no_voy', 'No voy', 'border-red-600 bg-red-600 text-white')}
          </div>
          {c.porStaff && <p className="mt-2 text-xs text-slate-500">Esta respuesta la cargó tu DT. Podés cambiarla.</p>}
          {c.respuesta === 'no_voy' && (
            <form
              className="mt-3"
              onSubmit={(e) => {
                e.preventDefault();
                void responder('no_voy');
              }}
            >
              <label htmlFor={`motivo-${c._id}-${c.jugadorId}`} className="block text-sm font-medium text-slate-700">
                Motivo <span className="font-normal text-slate-500">(opcional, lo ve sólo el staff)</span>
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id={`motivo-${c._id}-${c.jugadorId}`}
                  maxLength={200}
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-base sm:text-sm"
                />
                <button type="submit" disabled={guardando} className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">Guardar</button>
              </div>
            </form>
          )}
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-600">Tu respuesta: <strong>{LABEL[c.respuesta]}</strong></p>
      )}

      <details className="mt-3 text-sm text-slate-700">
        <summary className="min-h-11 cursor-pointer py-2 font-medium">Convocados ({c.convocados.length})</summary>
        <ul>{c.convocados.map((j) => <li key={j.jugadorId} className="flex justify-between py-1"><span>{j.jugador}</span><span className="text-slate-500">{LABEL[j.respuesta]}</span></li>)}</ul>
      </details>

      {c.compartirRival && (rival === undefined ? (
        <button type="button" onClick={() => void verRival()} className="min-h-11 text-sm font-semibold text-brand-700">Ver resumen del rival</button>
      ) : (
        <div className="space-y-2 text-sm text-slate-700">
          {!rival || (!rival.forma.length && !rival.historial.length && !rival.destacados.length) ? <p>Todavía no hay datos de este rival.</p> : (
            <>
              <Partidos titulo="Cómo viene el rival" partidos={rival.forma} />
              <Partidos titulo="Nosotros contra ellos" partidos={rival.historial} />
              {rival.destacados.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-800">Jugadores a seguir</p>
                  <ul>{rival.destacados.map((d) => <li key={d.jugadorId}>{d.jugador}: {Math.round(d.efectividad * 100)}% de efectividad en {d.partidos} partido{d.partidos === 1 ? '' : 's'}</li>)}</ul>
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </article>
  );
};

export default ConvocatoriaCard;
