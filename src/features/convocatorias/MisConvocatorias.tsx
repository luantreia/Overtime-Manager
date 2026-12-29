import { useEffect, useState } from 'react';
import ConvocatoriaCard from './ConvocatoriaCard';
import { getMisConvocatorias, type MiConvocatoria } from './convocatoriasService';

/**
 * Los partidos a los que te citaron. Sin convocatorias no ocupa lugar.
 * `soloPendientes` es para el inicio: sólo las que esperan respuesta, y una vez contestadas siguen
 * a la vista hasta salir de la pantalla, para poder corregir un toque equivocado.
 */
const MisConvocatorias = ({ soloPendientes = false }: { soloPendientes?: boolean }) => {
  const [lista, setLista] = useState<MiConvocatoria[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelado = false;
    getMisConvocatorias()
      .then((todas) => !cancelado && setLista(soloPendientes ? todas.filter((c) => c.abierta && c.respuesta === 'sin_respuesta') : todas))
      .catch(() => !cancelado && setError(true));
    return () => {
      cancelado = true;
    };
  }, [soloPendientes]);

  if (error) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">No pudimos cargar tus convocatorias. Recargá la página.</p>;
  }
  if (lista.length === 0) return null;
  return (
    <section aria-label="Convocatorias" className="space-y-3">
      <h2 className="text-lg font-semibold text-slate-900">{soloPendientes ? 'Te convocaron' : 'Tus convocatorias'}</h2>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {lista.map((c) => (
          <ConvocatoriaCard
            key={`${c._id}-${c.jugadorId}`}
            convocatoria={c}
            onCambio={(n) => setLista((prev) => prev.map((x) => (x._id === n._id && x.jugadorId === n.jugadorId ? n : x)))}
          />
        ))}
      </div>
    </section>
  );
};

export default MisConvocatorias;
