const formato = new Intl.RelativeTimeFormat('es-AR', { numeric: 'auto' });

const UNIDADES: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** "hace 5 minutos", "ayer", "hace 2 días" en es-AR. Vacío si la fecha no es válida. */
export const tiempoRelativo = (iso: string, ahora = Date.now()): string => {
  const instante = new Date(iso).getTime();
  if (Number.isNaN(instante)) return '';
  const segundos = (instante - ahora) / 1000;
  const [unidad, tamano] = UNIDADES.find(([, s]) => Math.abs(segundos) >= s) ?? UNIDADES[UNIDADES.length - 1];
  return formato.format(Math.round(segundos / tamano), unidad);
};
