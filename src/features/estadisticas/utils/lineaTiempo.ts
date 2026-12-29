/** Un partido en la línea de tiempo, con el valor que tomó en ese carril. */
export interface PuntoTiempo {
  partidoId: string;
  momento: Date;
  valor: number;
  titulo: string;
  detalle: string;
}

export interface Carril {
  id: string;
  nombre: string;
  nota?: string;
  /** Del más viejo al más nuevo. */
  puntos: PuntoTiempo[];
}

/**
 * Una columna por partido, en orden de fecha y compartida por todos los carriles: el mismo partido
 * cae en la misma vertical en el global y en su competencia. No es proporcional al tiempo porque
 * los torneos juntan muchos partidos en un día y quedarían encimados.
 */
export const columnasDe = (carriles: Carril[]) => {
  const porId = new Map<string, Date>();
  for (const c of carriles) for (const p of c.puntos) if (!porId.has(p.partidoId)) porId.set(p.partidoId, p.momento);
  const columnas = [...porId].map(([id, momento]) => ({ id, momento })).sort((a, b) => a.momento.getTime() - b.momento.getTime());
  let anterior: Date | null = null;
  return columnas.map((c) => {
    const cambiaAnio = anterior?.getFullYear() !== c.momento.getFullYear();
    const cambiaMes = cambiaAnio || anterior?.getMonth() !== c.momento.getMonth();
    anterior = c.momento;
    return { ...c, cambiaMes, cambiaAnio };
  });
};
