import { Link } from 'react-router-dom';
import { useEquipo } from '../../../app/providers/EquipoContext';

const ENLACE = 'inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-slate-50';

/** Para las pantallas que no aplican a LoD: dice por qué y cómo seguir, en vez de quedar vacías. */
const AvisoModoLod = ({ titulo, texto }: { titulo: string; texto: string }) => {
  const { equipos, seleccionarEquipo, seleccionarTodos } = useEquipo();
  return (
    <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-8 text-sm text-slate-600">
      <h2 className="text-lg font-semibold text-slate-900">{titulo}</h2>
      <p className="mt-1">{texto}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {equipos.length > 0 ? (
          <button
            type="button"
            onClick={() => (equipos.length > 1 ? seleccionarTodos() : seleccionarEquipo(equipos[0].id))}
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
          >
            {equipos.length > 1 ? 'Ver mis equipos' : `Ver ${equipos[0].nombre}`}
          </button>
        ) : null}
        <Link to="/plaza" className={ENLACE}>Ir a La Plaza</Link>
        <Link to="/lod/competencias" className={ENLACE}>Competencias LoD</Link>
      </div>
    </section>
  );
};

export default AvisoModoLod;
