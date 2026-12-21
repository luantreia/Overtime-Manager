import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';

interface Props {
  /** Throws por partido, tal como los devuelve /estadisticas/jugador/:id/resumen. */
  estadisticas?: Array<{ throws: number }>;
}

const PlayerStats: React.FC<Props> = ({ estadisticas = [] }) => {
  const chartData = estadisticas.map((s, idx) => ({ name: `P${idx + 1}`, throws: s.throws }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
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
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="throws" stroke="#2563eb" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};

export default PlayerStats;
