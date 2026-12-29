import { useId } from 'react';

interface Props {
  etiqueta: string;
  valor: string;
  onChange: (valor: string) => void;
  opciones: { valor: string; texto: string }[];
}

const SelectFiltro = ({ etiqueta, valor, onChange, opciones }: Props) => {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-xs font-semibold text-slate-600">{etiqueta}</label>
      <select
        id={id}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 min-h-11 w-full truncate rounded-lg border-slate-300 bg-white text-sm font-medium text-slate-700 focus:border-brand-500 focus:ring-brand-500/20"
      >
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </div>
  );
};

export default SelectFiltro;
