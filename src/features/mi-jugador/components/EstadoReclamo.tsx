import { Link } from 'react-router-dom';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import { reenviarVerificacion } from '../services/miJugadorService';

type Props = {
  nombre: string;
  /** La ficha está libre: pasa a ser suya apenas confirme el email. */
  faltaConfirmarEmail?: boolean;
  disputa?: boolean;
};

/** En qué quedó un reclamo que todavía no es suyo, y qué falta. */
const EstadoReclamo = ({ nombre, faltaConfirmarEmail, disputa }: Props) => {
  const { addToast } = useToast();

  const reenviar = async () => {
    try {
      const { message } = await reenviarVerificacion();
      addToast({ type: 'info', title: 'Confirmá tu email', message });
    } catch (err) {
      addToast({ type: 'error', title: 'No pudimos reenviar el mail', message: (err as Error)?.message });
    }
  };

  if (faltaConfirmarEmail) {
    return (
      <div role="status" className="rounded-lg bg-amber-50 px-4 py-3 text-left text-sm text-amber-900">
        <p className="font-semibold">Falta un paso: confirmá tu email.</p>
        <p className="mt-1">Abrí el link que te mandamos y la ficha de {nombre} pasa a ser tuya.</p>
        <button type="button" onClick={() => void reenviar()} className="min-h-11 font-semibold underline">
          Reenviar el mail
        </button>
      </div>
    );
  }

  return (
    <div role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-left text-sm text-emerald-900">
      <p className="font-semibold">Solicitud enviada para {nombre}.</p>
      <p className="mt-1">
        {disputa
          ? 'Primero responde el dueño actual. Si no contesta en 7 días o no está de acuerdo, decide Overtime.'
          : 'Primero responde quien maneja la ficha. Si no contesta en 7 días, decide Overtime.'}{' '}
        Podés seguirla en{' '}
        <Link to="/notificaciones" className="font-semibold underline">Notificaciones</Link>.
      </p>
    </div>
  );
};

export default EstadoReclamo;
