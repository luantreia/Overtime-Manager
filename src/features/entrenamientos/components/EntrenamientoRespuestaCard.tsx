import { useEffect, useState } from 'react';
import { CheckIcon, XMarkIcon, MapPinIcon, ClockIcon } from '@heroicons/react/24/outline';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import {
  admiteRespuesta,
  responderEntrenamiento,
  type MiEntrenamiento,
} from '../services/entrenamientoService';
import type { AsistenciaEntrenamientoRespuesta } from '../../../shared/types/modelos.generado';

const TIPO_LABEL: Record<string, string> = {
  general: 'Entrenamiento',
  fisico: 'Físico',
  tactico: 'Táctico',
  tecnico: 'Técnico',
  amistoso_interno: 'Amistoso interno',
  otro: 'Entrenamiento',
};

const ASISTENCIA_LABEL: Record<string, { texto: string; clase: string }> = {
  presente: { texto: 'Presente', clase: 'bg-emerald-100 text-emerald-800' },
  tarde: { texto: 'Llegaste tarde', clase: 'bg-amber-100 text-amber-800' },
  ausente: { texto: 'Ausente', clase: 'bg-red-100 text-red-800' },
  justificado: { texto: 'Justificado', clase: 'bg-slate-100 text-slate-700' },
};

const fechaLarga = (iso: string) =>
  new Date(iso).toLocaleString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

interface Props {
  entrenamiento: MiEntrenamiento;
  onCambio?: (id: string, respuesta: AsistenciaEntrenamientoRespuesta) => void;
  /**
   * `compacta` quita el marco y el lugar: es para la franja de pendientes del inicio, donde la
   * tarjeta va dentro de otra caja y lo que importa es responder en el primer pantallazo.
   */
  variante?: 'completa' | 'compacta';
}

/**
 * Una sesión con la pregunta que importa: "¿vas?". Los botones son grandes a propósito (se
 * usa desde el celular, a las apuradas). La respuesta se aplica al toque y se revierte con
 * aviso si el servidor la rechaza: es reversible y no pasa por aprobación, así que esperar
 * el round-trip sólo agregaría fricción.
 */
const EntrenamientoRespuestaCard = ({ entrenamiento: e, onCambio, variante = 'completa' }: Props) => {
  const { addToast } = useToast();
  const compacta = variante === 'compacta';
  const [respuesta, setRespuesta] = useState(e.respuesta);
  const [motivo, setMotivo] = useState(e.respuestaMotivo);
  const [guardando, setGuardando] = useState(false);
  const abierto = admiteRespuesta(e);

  // Si el padre refresca la lista, la tarjeta tiene que mostrar lo que llegó, no lo del primer render.
  useEffect(() => {
    setRespuesta(e.respuesta);
  }, [e.respuesta]);
  useEffect(() => {
    setMotivo(e.respuestaMotivo);
  }, [e.respuestaMotivo]);

  /**
   * Manda la respuesta. Tocar la opción ya elegida la vuelve a "sin respuesta" (el backend lo
   * acepta). El motivo sólo viaja con "no voy"; si falla el servidor, se revierte todo.
   */
  const responder = async (pedido: AsistenciaEntrenamientoRespuesta, motivoPedido?: string) => {
    if (guardando) return;
    const anterior = { respuesta, motivo };
    const nueva = pedido;
    const motivoNuevo = nueva === 'no_voy' ? (motivoPedido ?? motivo).slice(0, 200) : '';
    setRespuesta(nueva);
    setMotivo(motivoNuevo);
    setGuardando(true);
    try {
      await responderEntrenamiento(e._id, nueva, nueva === 'no_voy' ? motivoNuevo : undefined);
      onCambio?.(e._id, nueva);
    } catch (err: any) {
      setRespuesta(anterior.respuesta);
      setMotivo(anterior.motivo);
      addToast({ type: 'error', message: err?.message || 'No pudimos guardar tu respuesta' });
    } finally {
      setGuardando(false);
    }
  };

  const alternar = (opcion: 'voy' | 'no_voy') =>
    responder(respuesta === opcion ? 'sin_respuesta' : opcion);

  const asistencia = ASISTENCIA_LABEL[e.asistencia];
  const titulo = e.titulo || TIPO_LABEL[e.tipo ?? 'general'] || 'Entrenamiento';

  return (
    <article className={compacta ? '' : 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {!compacta && (
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
              {e.equipo?.nombre ?? 'Tu equipo'}
            </p>
          )}
          <h3 className={`${compacta ? 'font-semibold' : 'mt-0.5 font-semibold'} text-slate-900`}>{titulo}</h3>
          <p className="mt-1 flex items-center gap-1 text-sm capitalize text-slate-600">
            <ClockIcon className="h-4 w-4 shrink-0" aria-hidden />
            {fechaLarga(e.fecha)}
          </p>
          {e.lugar && !compacta && (
            <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-600">
              <MapPinIcon className="h-4 w-4 shrink-0" aria-hidden />
              {e.lugar}
            </p>
          )}
        </div>
        {e.estado === 'cancelado' && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
            Cancelado
          </span>
        )}
        {e.estado === 'realizado' && asistencia && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${asistencia.clase}`}>
            {asistencia.texto}
          </span>
        )}
      </div>

      {abierto ? (
        <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="¿Vas a este entrenamiento?">
          <button
            type="button"
            onClick={() => alternar('voy')}
            aria-pressed={respuesta === 'voy'}
            disabled={guardando}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
              respuesta === 'voy'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-emerald-50'
            }`}
          >
            <CheckIcon className="h-5 w-5" aria-hidden /> Voy
          </button>
          <button
            type="button"
            onClick={() => alternar('no_voy')}
            aria-pressed={respuesta === 'no_voy'}
            disabled={guardando}
            className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
              respuesta === 'no_voy'
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-red-50'
            }`}
          >
            <XMarkIcon className="h-5 w-5" aria-hidden /> No voy
          </button>
        </div>
      ) : (
        respuesta !== 'sin_respuesta' && (
          <p className="mt-3 text-sm text-slate-500">
            Respondiste: <strong>{respuesta === 'voy' ? 'Voy' : 'No voy'}</strong>
          </p>
        )
      )}

      {abierto && respuesta === 'no_voy' && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            void responder('no_voy', motivo);
          }}
        >
          <label htmlFor={`motivo-${e._id}`} className="block text-sm font-medium text-slate-700">
            Motivo <span className="font-normal text-slate-500">(opcional)</span>
          </label>
          <div className="flex gap-2">
            <input
              id={`motivo-${e._id}`}
              type="text"
              maxLength={200}
              enterKeyHint="send"
              value={motivo}
              onChange={(ev) => setMotivo(ev.target.value)}
              // Con el teclado abierto, la tarjeta puede quedar tapada: se la trae al centro para
              // que el campo y el botón Guardar sigan a la vista. `?.` por entornos sin scrollIntoView.
              onFocus={(ev) => ev.currentTarget.scrollIntoView?.({ block: 'center', behavior: 'smooth' })}
              disabled={guardando}
              // 16px en móvil: iOS Safari hace zoom por debajo de eso.
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
            />
            <button
              type="submit"
              disabled={guardando}
              className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      {!abierto && respuesta === 'no_voy' && motivo && (
        <p className="mt-1 text-sm text-slate-500">Motivo: {motivo}</p>
      )}
    </article>
  );
};

export default EntrenamientoRespuestaCard;
