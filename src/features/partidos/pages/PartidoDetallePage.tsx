import { Link, useParams } from 'react-router-dom';
import TusNumeros from '../../estadisticas/components/TusNumeros';
import { InformacionPartido } from '../components/InformacionPartido';

/**
 * Detalle de un partido como página (ruta /partidos/:id). Es el destino de "Datos" en la lista y
 * de los links de resultado. Si el partido no existe o no se puede ver, InformacionPartido muestra
 * el motivo con Reintentar; el link de arriba siempre permite volver a la lista.
 */
const PartidoDetallePage = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <nav aria-label="Navegación del partido">
        <Link to="/partidos" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Volver a partidos
        </Link>
      </nav>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-6">
        <InformacionPartido partidoId={id ?? null} />
      </div>

      {id ? <TusNumeros key={id} partidoId={id} /> : null}
    </div>
  );
};

export default PartidoDetallePage;
