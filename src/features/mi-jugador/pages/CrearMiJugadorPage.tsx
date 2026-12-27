import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../../shared/components/Toast/ToastProvider';
import { JUGADOR_STORAGE_KEY, useJugador } from '../../../app/providers/JugadorContext';
import ResultadoJugador from '../components/ResultadoJugador';
import {
  buscarJugadores,
  crearMiJugador,
  equiposDeJugador,
  reclamarJugador,
  traducirErrorMiJugador,
  type ErrorMiJugador,
  type JugadorBusqueda,
} from '../services/miJugadorService';

const inputClass =
  'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30';

const CrearMiJugadorPage = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { recargarJugadores } = useJugador();

  const [nombre, setNombre] = useState('');
  const [alias, setAlias] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<ErrorMiJugador | null>(null);

  const [parecidos, setParecidos] = useState<JugadorBusqueda[] | null>(null);
  // Con coincidencias, el usuario tiene que confirmar que ninguna es él antes de poder crear.
  const [confirmaNingunoSoyYo, setConfirmaNingunoSoyYo] = useState(false);
  const hayParecidos = (parecidos?.length ?? 0) > 0;
  const crearBloqueado = hayParecidos && !confirmaNingunoSoyYo;
  const [equipos, setEquipos] = useState<Record<string, string[] | null>>({});
  const [reclamandoId, setReclamandoId] = useState<string | null>(null);
  const [enviadoA, setEnviadoA] = useState<string | null>(null);

  const errorRef = useRef<HTMLParagraphElement>(null);

  // Búsqueda de parecidos con debounce mientras se escribe el nombre.
  useEffect(() => {
    const q = nombre.trim();
    setConfirmaNingunoSoyYo(false);
    if (q.length < 3) {
      setParecidos(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const lista = await buscarJugadores(q, ctrl.signal);
        setParecidos(lista);
        setEquipos({});
        lista.forEach((j) => {
          equiposDeJugador(j.id).then((eq) => setEquipos((prev) => ({ ...prev, [j.id]: eq })));
        });
      } catch (err) {
        if (ctrl.signal.aborted) return;
        // Un fallo de la búsqueda no bloquea crear: solo se oculta la sugerencia.
        setParecidos(null);
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [nombre]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const crear = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!nombre.trim()) {
      setError({ tipo: 'otro', mensaje: 'Escribí tu nombre para crear el jugador.' });
      return;
    }
    if (crearBloqueado) {
      setError({ tipo: 'otro', mensaje: 'Revisá las coincidencias y confirmá que ninguna sos vos.' });
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      // Solo nombre y alias: el backend decide la vinculación (userId) por sí mismo.
      const creado = await crearMiJugador({ nombre: nombre.trim(), alias: alias.trim() || undefined });
      // recargarJugadores lee el id guardado: lo dejamos como seleccionado antes de recargar.
      localStorage.setItem(JUGADOR_STORAGE_KEY, String(creado._id));
      await recargarJugadores();
      addToast({ type: 'success', title: '¡Listo!', message: 'Tu jugador ya está creado.' });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(traducirErrorMiJugador(err));
    } finally {
      setEnviando(false);
    }
  };

  const soyYo = async (jugador: JugadorBusqueda, motivo?: string) => {
    setReclamandoId(jugador.id);
    setError(null);
    try {
      await reclamarJugador(jugador.id, motivo);
      setEnviadoA(jugador.nombre);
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
        <h1 className="text-2xl font-semibold text-slate-900">Crear mi jugador</h1>
        <p className="mt-1 text-sm text-slate-500">
          Antes de crear, mirá si ya existís: si aparecés en la lista, reclamá esa ficha en lugar de crear otra.
        </p>
      </header>

      <form onSubmit={crear} className="space-y-4" noValidate>
        <div>
          <label htmlFor="crear-nombre" className="mb-1 block text-sm font-medium text-slate-700">
            Nombre completo <span className="text-rose-700" aria-hidden="true">*</span>
          </label>
          <input
            id="crear-nombre"
            type="text"
            name="nombre"
            autoComplete="name"
            required
            aria-required="true"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="crear-alias" className="mb-1 block text-sm font-medium text-slate-700">
            Alias <span className="font-normal text-slate-500">(opcional)</span>
          </label>
          <input
            id="crear-alias"
            type="text"
            name="alias"
            autoComplete="nickname"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            className={inputClass}
          />
        </div>

        {error && (
          <p ref={errorRef} role="alert" tabIndex={-1} className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error.mensaje}
            {error.tipo === 'ya-tiene-propio' && (
              <>
                {' '}
                <Link to="/jugadores" className="font-semibold underline">Ver mi ficha</Link>
              </>
            )}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando || crearBloqueado}
          aria-describedby={crearBloqueado ? 'crear-bloqueado-ayuda' : undefined}
          className="min-h-11 w-full rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-400 disabled:cursor-not-allowed disabled:bg-brand-300"
        >
          {enviando ? 'Creando…' : 'Crear mi jugador'}
        </button>
        {crearBloqueado && (
          <p id="crear-bloqueado-ayuda" className="text-sm text-slate-500">
            Antes de crear, marcá que ninguna de las coincidencias sos vos.
          </p>
        )}
      </form>

      {enviadoA && (
        <div role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <p className="font-semibold">Solicitud enviada para {enviadoA}.</p>
          <p className="mt-1">
            Primero responde quien maneja la ficha. Si no contesta en 7 días, decide Overtime. Podés seguirla en{' '}
            <Link to="/notificaciones" className="font-semibold underline">Notificaciones</Link>.
          </p>
        </div>
      )}

      {parecidos && parecidos.length > 0 && (
        <section aria-labelledby="parecidos-titulo" className="space-y-2">
          <h2 id="parecidos-titulo" className="text-sm font-semibold text-slate-900">¿Sos alguno de estos?</h2>
          <p role="status" className="text-sm text-slate-500">
            {parecidos.length} {parecidos.length === 1 ? 'coincidencia' : 'coincidencias'} con ese nombre.
          </p>
          <ul className="space-y-2">
            {parecidos.map((j) => (
              <ResultadoJugador
                key={j.id}
                jugador={j}
                equipos={equipos[j.id]}
                modo="mio"
                enviando={reclamandoId === j.id}
                onEnviar={soyYo}
              />
            ))}
          </ul>
          <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={confirmaNingunoSoyYo}
              onChange={(e) => setConfirmaNingunoSoyYo(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>No, ninguna de estas coincidencias soy yo.</span>
          </label>
        </section>
      )}
    </div>
  );
};

export default CrearMiJugadorPage;
