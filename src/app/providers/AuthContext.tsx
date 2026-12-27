import type { ReactNode } from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { login as loginRequest, getProfile } from '../../features/auth/services/authService';
import type { Usuario } from '../../types';
import { identificarUsuario } from '../../shared/observabilidad/sentry';
import {
  alVolverALaApp,
  cerrarSesionCompartida,
  compartirSesion,
  reiniciarSiCambioLaCuenta,
  sincronizarSesion,
} from '../../shared/utils/sesionCompartida';

type AuthContextValue = {
  user: Usuario | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  /**
   * Abre sesión con tokens que ya tenemos, sin pasar por email y contraseña.
   *
   * Lo usa el canje de invitaciones: ese endpoint crea la cuenta Y devuelve los tokens en la
   * misma respuesta. Sin esto habría que pedirle al jugador que inicie sesión con la contraseña
   * que acaba de tipear, en la pantalla siguiente, que es exactamente el paso que hace que la
   * gente abandone un onboarding.
   */
  establecerSesion: (datos: { user: Usuario; accessToken: string; refreshToken?: string }) => void;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  /** Motivo por el que se cerró la sesión sin que el usuario la cierre (p. ej. token vencido). */
  sessionMessage: string | null;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_STORAGE_KEY = 'overtime_token';
const REFRESH_TOKEN_STORAGE_KEY = 'overtime_refresh_token';

const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);
const getStoredRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);

const setStoredToken = (token: string | null) => {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    return;
  }
  localStorage.removeItem(TOKEN_STORAGE_KEY);
};

const setStoredRefreshToken = (token: string | null) => {
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
    return;
  }
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
};

type AuthProviderProps = {
  children: ReactNode;
};

const statusDe = (err: unknown): number | undefined =>
  (err as { status?: number } | null)?.status;

/** Solo 401/403 significan que el token ya no sirve. Red caída o 5xx no prueban nada de la sesión. */
const esSesionInvalida = (err: unknown) => [401, 403].includes(statusDe(err) ?? 0);

const mensajeDeLogin = (err: unknown): string => {
  // El código de soporte lo agrega authFetch al mensaje; los textos fijos de abajo lo pierden,
  // así que se vuelve a agregar acá.
  const codigo = (err as { codigoSoporte?: string } | null)?.codigoSoporte;
  const conCodigo = (texto: string) => (codigo ? `${texto} (código: ${codigo})` : texto);
  const status = statusDe(err);
  if (status === 429) return conCodigo('Demasiados intentos. Esperá unos minutos antes de volver a probar.');
  if (status === 401) return conCodigo('Credenciales inválidas');
  if (status === undefined || status >= 500) return conCodigo('El servicio no está disponible. Probá de nuevo en unos minutos.');
  return (err as Error)?.message || 'No pudimos iniciar sesión.';
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [, setRefreshToken] = useState<string | null>(() => getStoredRefreshToken());
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  // Al abrir se espera a saber de quién es la sesión: pudo cambiar la cuenta en otra app, y mostrar
  // la guardada acá dejaría ver los datos de la persona anterior.
  const [buscandoSesion, setBuscandoSesion] = useState<boolean>(true);
  const usuarioActual = useRef<string | null>(null);
  usuarioActual.current = user?.id ?? null;

  const handleProfileLoad = useCallback(async () => {
    try {
      setLoading(true);
      const profile = await getProfile();
      setUser(profile);
      setError(null);
    } catch (err) {
      console.error(err);
      if (esSesionInvalida(err)) {
        setUser(null);
        setStoredToken(null);
        setStoredRefreshToken(null);
        setToken(null);
        setRefreshToken(null);
        setSessionMessage('Tu sesión venció. Volvé a iniciar sesión.');
      } else {
        // Red caída, servidor dormido o 5xx: la sesión sigue en el storage. ProtectedRoute
        // muestra el error con un botón para reintentar (refreshProfile).
        setError('No pudimos cargar tu perfil. Revisá tu conexión e intentá de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (buscandoSesion) return;
    if (token) {
      void handleProfileLoad();
    } else {
      setLoading(false);
    }
  }, [handleProfileLoad, token, buscandoSesion]);

  /** Toma la sesión abierta (o cerrada) desde otra app de Overtime. */
  useEffect(() => {
    const sincronizar = async () => {
      const resultado = await sincronizarSesion<Usuario>();
      if (reiniciarSiCambioLaCuenta(usuarioActual.current)) return;
      // Misma cuenta: sólo se renovaron los tokens guardados. Tocar el estado recargaría la pantalla
      // y se perdería lo que se esté cargando.
      if (resultado.tipo === 'abierta' && resultado.sesion.user.id !== usuarioActual.current) {
        const { sesion } = resultado;
        setToken(sesion.accessToken);
        setRefreshToken(sesion.refreshToken);
        setUser(sesion.user);
        setError(null);
        setSessionMessage(null);
      }
      if (resultado.tipo === 'cerrada') {
        setUser(null);
        setToken(null);
        setRefreshToken(null);
      }
    };
    void sincronizar().finally(() => setBuscandoSesion(false));
    return alVolverALaApp(() => void sincronizar());
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      setLoading(true);
      const { accessToken, refreshToken: rt, user } = await loginRequest({ email, password });
      setStoredToken(accessToken);
      setStoredRefreshToken(rt);
      setToken(accessToken);
      setRefreshToken(rt ?? null);
      setUser(user);
      setError(null);
      setSessionMessage(null);
      compartirSesion(rt);
    } catch (err) {
      console.error(err);
      const mensaje = mensajeDeLogin(err);
      setError(mensaje);
      setUser(null);
      setStoredToken(null);
      setStoredRefreshToken(null);
      setToken(null);
      setRefreshToken(null);
      throw new Error(mensaje);
    } finally {
      setLoading(false);
    }
  }, []);

  const establecerSesion = useCallback(
    ({ user: usuario, accessToken, refreshToken: rt }: { user: Usuario; accessToken: string; refreshToken?: string }) => {
      setStoredToken(accessToken);
      setStoredRefreshToken(rt ?? null);
      setToken(accessToken);
      setRefreshToken(rt ?? null);
      setUser(usuario);
      setError(null);
      setLoading(false);
      compartirSesion(rt);
    },
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setStoredRefreshToken(null);
    setUser(null);
    setToken(null);
    setRefreshToken(null);
    cerrarSesionCompartida();
  }, []);

  const refreshProfile = useCallback(async () => {
    await handleProfileLoad();
  }, [handleProfileLoad]);


  /**
   * Un efecto que sigue al estado, en vez de avisarle a Sentry en cada lugar donde `user`
   * cambia. Una sola fuente no se puede desincronizar: si mañana aparece otra transición,
   * esta queda cubierta.
   */
  useEffect(() => {
    identificarUsuario(user ? { id: user.id, rol: (user as { rol?: string }).rol } : null);
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      loading: loading || buscandoSesion,
      error,
      isAuthenticated: Boolean(user),
      token: buscandoSesion ? null : token,
      login,
      establecerSesion,
      logout,
      refreshProfile,
      sessionMessage,
    }),
    [user, loading, buscandoSesion, error, token, login, establecerSesion, logout, refreshProfile, sessionMessage]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};

export const useToken = () => {
  const { token } = useAuth();
  return token;
};
