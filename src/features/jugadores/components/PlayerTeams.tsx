import React, { useEffect, useState } from 'react';
import type { Jugador, Equipo } from '../../../types';
import ModalBase from '../../../shared/components/ModalBase/ModalBase';
import { crearSolicitudEdicion, getSolicitudesEdicion } from '../../../shared/features/solicitudes';
import { useToast } from '../../../shared/components/Toast/ToastProvider';

interface Props {
  jugador: Jugador;
  equipos?: Equipo[];
  contratosPorEquipo?: Record<string, any>;
  onEditarContrato?: (equipoId: string) => void;
}

const MOTIVO_MAX = 200;

/**
 * Equipos del jugador con sus contratos. Cada contrato vigente puede pedir su baja: la solicitud
 * `jugador-equipo-eliminar` la aprueba un administrador del equipo o de la ficha, no el jugador.
 */
const PlayerTeams: React.FC<Props> = ({ jugador, equipos = [], contratosPorEquipo = {}, onEditarContrato }) => {
  const { addToast } = useToast();
  // ids de contrato (JugadorEquipo) que ya tienen una baja pendiente.
  const [bajasPendientes, setBajasPendientes] = useState<Set<string>>(new Set());
  const [paraDejar, setParaDejar] = useState<{ contratoId: string; equipoNombre: string } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);

  // Bajas pendientes visibles para quien mira (scope related). Si la consulta falla, el botón
  // queda disponible: el backend rechaza un duplicado y el error se muestra al enviar.
  useEffect(() => {
    let cancelado = false;
    getSolicitudesEdicion({ tipo: 'jugador-equipo-eliminar', estado: 'pendiente', scope: 'related', limit: 100 })
      .then((resp) => {
        if (cancelado) return;
        const ids = resp.solicitudes
          .map((s) => String(s.datosPropuestos?.contratoId ?? ''))
          .filter((id) => id !== '');
        setBajasPendientes(new Set(ids));
      })
      .catch(() => {
        if (!cancelado) setBajasPendientes(new Set());
      });
    return () => {
      cancelado = true;
    };
  }, [jugador.id]);

  const cerrar = () => {
    if (enviando) return;
    setParaDejar(null);
    setMotivo('');
    setErrorBaja(null);
  };

  const confirmarBaja = async () => {
    if (!paraDejar) return;
    setEnviando(true);
    setErrorBaja(null);
    try {
      const motivoLimpio = motivo.trim().slice(0, MOTIVO_MAX);
      await crearSolicitudEdicion({
        tipo: 'jugador-equipo-eliminar',
        datosPropuestos: {
          contratoId: paraDejar.contratoId,
          ...(motivoLimpio ? { motivo: motivoLimpio } : {}),
        },
      });
      const contratoId = paraDejar.contratoId;
      setBajasPendientes((prev) => new Set(prev).add(contratoId));
      addToast({
        type: 'success',
        title: 'Baja solicitada',
        message: 'Un administrador del equipo tiene que aprobarla. Hasta entonces seguís figurando en el equipo.',
      });
      setParaDejar(null);
      setMotivo('');
    } catch (err) {
      setErrorBaja(err instanceof Error ? err.message : 'No pudimos enviar la solicitud de baja.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <header className="mb-4">
        <h3 className="text-lg font-semibold">Equipos</h3>
        <p className="text-sm text-slate-500">Equipos en los que participa el jugador y contratos asociados.</p>
      </header>

      {equipos.length === 0 ? (
        <p className="text-sm text-slate-500">No hay equipos asociados a este jugador.</p>
      ) : (
        <ul className="space-y-2 text-sm text-slate-700">
          {equipos.map((eq) => {
            const contrato = contratosPorEquipo?.[eq.id];
            const vigente = contrato?.estado === 'aceptado';
            const bajaPedida = contrato ? bajasPendientes.has(contrato._id) : false;
            return (
              <li key={eq.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2">
                <div>
                  <div className="break-words font-medium text-slate-900">{eq.nombre}</div>
                  {eq.descripcion ? <div className="text-xs text-slate-500">{eq.descripcion}</div> : null}
                  {contrato ? (
                    <div className="text-xs text-slate-500">Rol: {contrato.rol || 'jugador'}</div>
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  {contrato && onEditarContrato ? (
                    <button
                      type="button"
                      onClick={() => onEditarContrato(eq.id)}
                      className="min-h-11 rounded-lg px-3 text-sm font-medium bg-brand-50 text-brand-600 border border-brand-100"
                    >
                      Editar contrato
                    </button>
                  ) : null}
                  {vigente && bajaPedida ? (
                    <span className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
                      Baja solicitada
                    </span>
                  ) : null}
                  {vigente && !bajaPedida ? (
                    <button
                      type="button"
                      onClick={() => setParaDejar({ contratoId: contrato._id, equipoNombre: eq.nombre })}
                      aria-label={`Dejar ${eq.nombre}`}
                      className="min-h-11 rounded-lg border border-rose-200 bg-white px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"
                    >
                      Dejar este equipo
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ModalBase
        isOpen={paraDejar !== null}
        onClose={cerrar}
        title={`Dejar ${paraDejar?.equipoNombre ?? 'el equipo'}`}
        subtitle="Pedido de baja de tu contrato"
        size="md"
      >
        <div className="space-y-4 text-sm text-slate-700">
          <p>
            Un administrador del equipo tiene que aprobarla. Hasta que se apruebe, seguís figurando en el equipo.
          </p>
          <div>
            <label htmlFor="motivo-baja" className="mb-1 block font-medium text-slate-800">
              Motivo <span className="font-normal text-slate-500">(opcional)</span>
            </label>
            <textarea
              id="motivo-baja"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={MOTIVO_MAX}
              rows={3}
              disabled={enviando}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base sm:text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          {errorBaja ? (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-rose-800">{errorBaja}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cerrar}
              disabled={enviando}
              className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void confirmarBaja()}
              disabled={enviando}
              className="min-h-11 rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              {enviando ? 'Enviando…' : 'Pedir baja'}
            </button>
          </div>
        </div>
      </ModalBase>
    </section>
  );
};

export default PlayerTeams;
