interface Props {
  partidos: number;
  hits: number;
  catches: number;
}

/** Tres números de los partidos que suman (con el filtro aplicado). Compactos: caben en una fila en 343 px. */
const TotalesCompactos = ({ partidos, hits, catches }: Props) => {
  const tiles = [
    { etiqueta: 'Partidos', valor: partidos },
    { etiqueta: 'Hits', valor: hits },
    { etiqueta: 'Catches', valor: catches },
  ];
  return (
    <section aria-label="Totales" className="grid grid-cols-3 gap-2 sm:gap-4">
      {tiles.map((t) => (
        <div key={t.etiqueta} className="rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-card">
          <p className="text-xs text-slate-500">{t.etiqueta}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{t.valor.toLocaleString('es-AR')}</p>
        </div>
      ))}
    </section>
  );
};

export default TotalesCompactos;
