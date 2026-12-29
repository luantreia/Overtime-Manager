import { CAMPOS } from '../services/misNumerosService';
import { CAMPO_LABEL, COLOR_METRICA, type DetalleSet } from '../utils/misPartidos';

/** Set a set: cada columna es un set, en orden, y cada fila una stat. */
const TablaSets = ({ sets, titulo }: { sets: DetalleSet[]; titulo: string }) => (
  <table className="text-2xs tabular-nums text-slate-700">
    <caption className="sr-only">Set a set: {titulo}</caption>
    <thead>
      <tr className="text-slate-600">
        <th scope="col" className="pr-1 text-left font-medium">Set</th>
        {sets.map((s) => <th key={s.numero} scope="col" className="w-6 text-center font-medium">{s.numero}</th>)}
        <th scope="col" className="w-7 text-center font-medium"><abbr title="Total" className="no-underline">T</abbr></th>
      </tr>
    </thead>
    <tbody>
      {CAMPOS.map((c) => (
        <tr key={c}>
          <th scope="row" className="whitespace-nowrap pr-1 text-left font-medium">
            <span aria-hidden="true" className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: COLOR_METRICA[c] }} />
            {CAMPO_LABEL[c]}
          </th>
          {sets.map((s) => <td key={s.numero} className="text-center">{s[c]}</td>)}
          <td className="text-center font-bold text-slate-900">{sets.reduce((t, s) => t + s[c], 0)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export default TablaSets;
