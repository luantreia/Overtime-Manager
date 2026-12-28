import { Button, Overlay } from 'overtime-kit';
import { CAMPOS, type PartidoRef } from '../services/misNumerosService';
import { nombreDePartido } from '../utils/misPartidos';
import { diaPartido, formatFechaPartido } from '../../../shared/utils/fechaPartido';
import type { MisNumerosApi } from '../hooks/useMisNumeros';

/** Los dos diálogos de "Mis números": elegir el partido y cargar/editar los totales. */
const EditorMisNumeros = ({ mis }: { mis: MisNumerosApi }) => {
  const { editando, setEditando, eligiendoPartido, setEligiendoPartido, disponibles, ocupado, empezarEn, guardar, borrarEdicion } = mis;

  return (
    <>
      <Overlay
        isOpen={eligiendoPartido}
        onClose={() => setEligiendoPartido(false)}
        size="md"
        title="¿Qué partido querés cargar?"
        subtitle="Partidos de tus equipos, jugados, en los que todavía no cargaste nada."
      >
        {disponibles.length === 0 ? (
          <p className="text-sm text-slate-500">No hay partidos disponibles.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {disponibles.map((p: PartidoRef) => (
              <li key={p._id}>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => void empezarEn(p)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-1 py-2.5 text-left text-sm hover:bg-slate-50"
                >
                  <span className="min-w-0 truncate">{nombreDePartido(p)}</span>
                  <span className="shrink-0 text-xs text-slate-500">{formatFechaPartido(diaPartido(p.fecha))}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Overlay>

      <Overlay
        isOpen={!!editando}
        onClose={() => setEditando(null)}
        size="sm"
        title="Mis números"
        subtitle={editando ? `${nombreDePartido(editando.partido)} · ${formatFechaPartido(diaPartido(editando.partido.fecha))}` : undefined}
        footer={
          <div className="flex justify-between gap-2">
            <Button variant="outline" size="sm" disabled={ocupado} onClick={borrarEdicion}>
              Borrar
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditando(null)}>Cancelar</Button>
              <Button variant="primary" size="sm" loading={ocupado} onClick={() => void guardar()}>Guardar</Button>
            </div>
          </div>
        }
      >
        {editando && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {CAMPOS.map((c) => (
                <label key={c} className="text-sm capitalize text-slate-600">
                  {c}
                  <input
                    type="number"
                    min={0}
                    max={999}
                    inputMode="numeric"
                    className="mt-1 block h-11 w-full rounded-md border border-slate-300 px-2 text-right text-base tabular-nums"
                    value={editando.totales[c]}
                    onChange={(e) =>
                      setEditando({ ...editando, totales: { ...editando.totales, [c]: Math.max(0, Math.trunc(Number(e.target.value) || 0)) } })
                    }
                  />
                </label>
              ))}
            </div>
            <label className="block text-sm text-slate-600">
              Notas (si aportás tus números, también las ve el cuerpo técnico)
              <textarea
                rows={2}
                maxLength={1000}
                className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-base"
                value={editando.notas}
                onChange={(e) => setEditando({ ...editando, notas: e.target.value })}
              />
            </label>
            <p className="text-xs text-slate-500">Totales del partido entero. No cambia nada oficial.</p>
          </div>
        )}
      </Overlay>
    </>
  );
};

export default EditorMisNumeros;
