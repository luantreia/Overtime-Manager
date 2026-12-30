// Destinos de las otras apps del ecosistema. Las apps no comparten sesión: el usuario tiene que
// iniciar sesión de nuevo en cada una. Los valores de producción son el fallback si la variable
// de entorno no está definida (ver .env.example).

/** Gestión de equipos (dodgeballmanager). */
export const DT_URL: string = process.env.REACT_APP_DT_URL || 'https://dt.overtimedodgeball.com';

/** Panel de las organizaciones. */
export const ORGANIZACIONES_URL: string = process.env.REACT_APP_ORGANIZACIONES_URL || 'https://organizaciones.overtimedodgeball.com';

/** Control de partido en vivo (Overtime-Partido). */
export const PARTIDO_URL: string = process.env.REACT_APP_PARTIDO_URL || 'https://partido.overtimedodgeball.com';

/** Roles de partido que dan acceso a Overtime-Partido. */
export const ROLES_PLANILLERO_PARTIDO = ['planillero', 'mesa', 'arbitro', 'arbitro_segundo', 'arbitro_linea', 'cronometrista', 'transmision'] as const;

/** Sitio público (perfiles de jugador, competencias, ranking). */
export const PUBLIC_URL: string = process.env.REACT_APP_PUBLIC_URL || 'https://overtimedodgeball.com';
