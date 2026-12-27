import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { getJugadores, getCurrentJugador } from '../../features/jugadores/services/jugadorService';
import { useAuth } from './AuthContext';
import type { Jugador } from '../../types';

type JugadorContextValue = {
	jugadores: Jugador[];
	jugadorSeleccionado: Jugador | null;
	loading: boolean;
	seleccionarJugador: (jugadorId: string) => void;
	recargarJugadores: () => Promise<void>;
};

const JugadorContext = createContext<JugadorContextValue | undefined>(undefined);

export const JUGADOR_STORAGE_KEY = 'overtime_jugador_actual';

export const JugadorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const { token } = useAuth();
	const [jugadores, setJugadores] = useState<Jugador[]>([]);
	const [jugadorSeleccionado, setJugadorSeleccionado] = useState<Jugador | null>(null);
	const [loading, setLoading] = useState<boolean>(true);

	// De qué cuenta es lo cargado. Hasta que coincida con la actual se sigue mostrando "cargando", y una
	// respuesta de la cuenta anterior que llega tarde se descarta.
	const [cargadoPara, setCargadoPara] = useState<string | null | undefined>(undefined);
	const cuentaVigente = useRef(token);
	cuentaVigente.current = token;

	const cargarJugadores = useCallback(async () => {
		if (!token) {
			setJugadores([]);
			setJugadorSeleccionado(null);
			setCargadoPara(token);
			setLoading(false);
			return;
		}
		try {
			setLoading(true);
			// La lista son sólo fichas de esta cuenta: la propia (vinculada por userId) más las que
			// administra. Nunca se elige a "el primero de la lista": sin perfil propio y sin elección
			// guardada no se muestra a nadie (antes una cuenta nueva veía los datos de otra persona).
			const [propioRes, adminRes] = await Promise.allSettled([getCurrentJugador(), getJugadores()]);
			if (cuentaVigente.current !== token) return;
			const propio = propioRes.status === 'fulfilled' ? propioRes.value : null;
			const administrados = adminRes.status === 'fulfilled' ? adminRes.value : [];
			const lista = propio
				? [propio, ...administrados.filter((j) => j.id !== propio.id)]
				: administrados;
			setJugadores(lista);

			const storedId = localStorage.getItem(JUGADOR_STORAGE_KEY);
			const guardado = storedId ? lista.find((j) => j.id === storedId) : undefined;
			setJugadorSeleccionado(guardado ?? propio ?? null);
		} catch (error) {
			console.error('Error cargando jugadores', error);
			setJugadores([]);
			setJugadorSeleccionado(null);
		} finally {
			if (cuentaVigente.current === token) {
				setCargadoPara(token);
				setLoading(false);
			}
		}
	}, [token]);

	/**
	 * Atado al token, no a `[]`. Sin sesión no hay jugadores que pedir —y pedirlos igual es un
	 * 401 en la pantalla de login o en el canje de invitaciones—; y después de iniciar sesión
	 * esto tiene que volver a correr, cosa que con `[]` no pasaba hasta recargar la página.
	 */
	useEffect(() => {
		void cargarJugadores();
	}, [cargarJugadores]);

	const seleccionarJugador = useCallback(
		(jugadorId: string) => {
			const next = jugadores.find((j) => j.id === jugadorId) ?? null;
			setJugadorSeleccionado(next);
			if (next) {
				localStorage.setItem(JUGADOR_STORAGE_KEY, next.id);
			} else {
				localStorage.removeItem(JUGADOR_STORAGE_KEY);
			}
		},
		[jugadores]
	);

	const value = useMemo(
		() => ({ jugadores, jugadorSeleccionado, loading: loading || cargadoPara !== token, seleccionarJugador, recargarJugadores: cargarJugadores }),
		[jugadores, jugadorSeleccionado, loading, cargadoPara, token, seleccionarJugador, cargarJugadores]
	);

	return <JugadorContext.Provider value={value}>{children}</JugadorContext.Provider>;
};

export const useJugador = () => {
	const context = useContext(JugadorContext);
	if (!context) {
		throw new Error('useJugador debe utilizarse dentro de JugadorProvider');
	}
	return context;
};
