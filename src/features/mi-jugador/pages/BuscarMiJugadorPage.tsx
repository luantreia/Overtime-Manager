import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import ResultadoJugador from '../components/ResultadoJugador';
import {
  buscarJugadores,
  equiposDeJugador,
  pedirAdministrarJugador,
  reclamarJugador,
  traducirErrorMiJugador,
  type ErrorMiJugador,
  type JugadorBusqueda,
} from '../services/miJugadorService';

const BuscarMiJugadorPage = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  // ?para=otro: misma búsqueda, pero para pedir administrar la ficha de otra persona.
  const [params] = useSearchParams();
  const modo = params.get('para') === 'otro' ? 'otro' : 'mio';

  const [texto, setTexto] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [resultados, setResultados] = useState<JugadorBusqueda[] | null>(null);
  const [equipos, setEquipos] = useState<Record<string, string[] | null>>({});
  const [error, setError] = useState<ErrorMiJugador | null>(null);
  const [reclamandoId, setReclamandoId] = useState<string | null>(null);
  const [enviadoA, setEnviadoA] = useState<{ nombre: string; disputa: boolean } | null>(null);

  const primerResultado = useRef<HTMLButtonElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  // Foco: tras buscar, al primer resultado; ante un error, al mensaje de error.
  useEffect(() => {
    if (resultados && resultados.length > 0) primerResultado.current?.focus();
  }, [resultados]);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const buscar = async (evento: FormEvent) => {
    evento.preventDefault();
    const q = texto.trim();
    if (q.length < 2) {
      setError({ tipo: 'otro', mensaje: 'Escribí al menos 2 letras para buscar.' });
      setResultados(null);
      return;
    }
    setBuscando(true);
    setError(null);
    setEnviadoA(null);
    try {
      const lista = await buscarJugadores(q);
      setResultados(lista);
      setEquipos({});
      lista.forEach((j) => {
        equiposDeJugador(j.id).then((eq) => setEquipos((prev) => ({ ...prev, [j.id]: eq })));
      });
    } catch (err) {
      setResultados(null);
      setError(traducirErrorMiJugador(err));
    } finally {
      setBuscando(false);
    }
  };

  const enviar = async (jugador: JugadorBusqueda, motivo?: string) => {
    setReclamandoId(jugador.id);
    setError(null);
    try {
      let disputa = false;
      if (modo === 'otro') await pedirAdministrarJugador(jugador.id, motivo ?? '');
      else disputa = Boolean((await reclamarJugador(jugador.id, motivo)).disputa);
      setEnviadoA({ nombre: jugador.nombre, disputa });
      setResultados(null);
      addToast({ type: 'success', title: 'Solicitud enviada' });
    } catch (err) {
      setError(traducirErrorMiJugador(err));
    } finally {
      setReclamandoId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">{modo === 'otro' ? 'Administrar otro jugador' : 'Buscar mi jugador'}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {modo === 'otro'
            ? 'Buscá la ficha de la persona, por ejemplo un hijo. Lo aprueba quien hoy la maneja.'
            : 'Escribí tu nombre o alias. Si aparece tu ficha, reclamala, aunque ya tenga dueño.'}
        </p>
      </header>

      <form onSubmit={buscar} className="flex gap-2" role="search">
        <div className="min-w-0 flex-1">
          <label htmlFor="buscar-jugador" className="mb-1 block text-sm font-medium text-slate-700">
            Nombre o alias
          </label>
          <input
            id="buscar-jugador"
            type="search" enterKeyHint="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoComplete="off"
            placeholder="Ej.: Juan Pérez"
            className="w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
        </div>
        <button
          type="submit"
          disabled={buscando}
          className="min-h-11 self-end rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-400 disabled:cursor-not-allowed disabled:bg-brand-300"
        >
          {buscando ? 'Buscando…' : 'Buscar'}
        </button>
      </form>

      {error && (
        <p ref={errorRef} role="alert" tabIndex={-1} className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error.mensaje}
          {error.tipo === 'ya-tiene-propio' && (
            <>
              {' '}
              <Link to="/dashboard" className="font-semibold underline">Ir a mi panel</Link>
            </>
          )}
        </p>
      )}

      {enviadoA && (
        <div role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <p className="font-semibold">Solicitud enviada para {enviadoA.nombre}.</p>
          <p className="mt-1">
            {enviadoA.disputa
              ? 'Primero responde el dueño actual. Si no contesta en 7 días o no está de acuerdo, decide Overtime.'
              : 'Primero responde quien maneja la ficha. Si no contesta en 7 días, decide Overtime.'}{' '}
            Podés seguirla en{' '}
            <Link to="/notificaciones" className="font-semibold underline">Notificaciones</Link>.
          </p>
        </div>
      )}

      {resultados && (
        <section aria-labelledby="resultados-buscar">
          <h2 id="resultados-buscar" className="sr-only">Resultados</h2>
          <p role="status" className="mb-2 text-sm text-slate-500">
            {resultados.length === 0
              ? 'No encontramos jugadores con ese nombre.'
              : `${resultados.length} ${resultados.length === 1 ? 'resultado' : 'resultados'}`}
          </p>
          <ul className="space-y-2">
            {resultados.map((j, i) => (
              <ResultadoJugador
                key={j.id}
                jugador={j}
                equipos={equipos[j.id]}
                modo={modo}
                enviando={reclamandoId === j.id}
                onEnviar={enviar}
                refButton={i === 0 ? primerResultado : undefined}
              />
            ))}
          </ul>
        </section>
      )}

      {modo === 'mio' && <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
        <p>¿No aparecés en la búsqueda?</p>
        <button
          type="button"
          onClick={() => navigate('/mi-jugador/crear')}
          className="min-h-11 inline-flex items-center self-start font-semibold text-brand-600 underline hover:text-brand-700"
        >
          Crear mi jugador
        </button>
      </div>}
    </div>
  );
};

export default BuscarMiJugadorPage;
