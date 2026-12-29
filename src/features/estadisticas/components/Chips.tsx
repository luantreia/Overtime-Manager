interface Props<T extends string> {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T;
  onChange: (valor: T) => void;
}

/** Elegir uno entre pocos, siempre a la vista. */
function Chips<T extends string>({ etiqueta, opciones, valor, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={etiqueta} className="flex flex-wrap gap-2">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={o.valor === valor}
          onClick={() => onChange(o.valor)}
          className={`min-h-[44px] rounded-full border px-3 text-sm font-semibold sm:px-4 ${
            o.valor === valor ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

export default Chips;
