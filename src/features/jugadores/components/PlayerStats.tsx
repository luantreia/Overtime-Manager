import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { diaPartido, fechaDePartido, formatFechaPartido } from '../../../shared/utils/fechaPartido';

/** Un partido de la serie. `fecha` y `rival` son opcionales: sin ellos el eje cae a "P1…Pn". */
export interface PartidoStat {
  throws: number;
  fecha?: string | null;
  rival?: string | null;
}

interface Props {
  /** Del más reciente al más viejo, tal como los devuelve /estadisticas/jugador/:id/resumen. */
  estadisticas?: PartidoStat[];
}

const fechaCorta = (iso?: string | null): string | null =>
  fechaDePartido(iso)?.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' }) ?? null;

const PlayerStats: React.FC<Props> = ({ estadisticas = [] }) => {
  // Cronológico para el gráfico: el primero a la izquierda.
  const chartData = [...estadisticas].reverse().map((s, idx) => ({
    name: fechaCorta(s.fecha) ?? `P${idx + 1}`,
    throws: s.throws,
    rival: s.rival ?? '',
    fechaLarga: s.fecha ? formatFechaPartido(diaPartido(s.fecha)) : '',
  }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <header className="mb-4">
        <h3 className="text-lg font-semibold">Estadísticas</h3>
        <p className="text-sm text-slate-500">Throws por partido.</p>
      </header>

      {chartData.length === 0 ? (
        <p className="text-sm text-slate-500">No hay datos de estadísticas disponibles.</p>
      ) : (
        <div style={{ width: '100%', height: 200 }}>
          <ResponsiveContainer width="100%" height={200} minWidth={0}>
            <LineChart data={chartData}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" minTickGap={12} />
              <YAxis width={28} tick={{ fontSize: 11 }} />
              <Tooltip
                labelFormatter={(_label, payload) => {
                  const punto = payload?.[0]?.payload as { fechaLarga?: string; rival?: string } | undefined;
                  return [punto?.fechaLarga, punto?.rival].filter(Boolean).join(' · ');
                }}
              />
              <Line type="monotone" dataKey="throws" stroke="#2563eb" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};

export default PlayerStats;
