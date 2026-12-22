import React, { useState } from 'react';
import type { Jugador } from '../../../types';
import { Input, Select } from '../../../shared/components/ui';

const GENERO_OPCIONES = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'otro', label: 'Otro' },
];

interface Props {
  jugador: Jugador;
  onSave?: (data: Partial<Jugador>) => Promise<void>;
}

const PlayerDetails: React.FC<Props> = ({ jugador, onSave }) => {
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({
    nombre: jugador.nombre ?? '',
    tag: jugador.tag ?? '',
    alias: jugador.alias ?? '',
    genero: jugador.genero ?? 'otro',
    foto: jugador.foto ?? '',
    nacionalidad: jugador.nacionalidad ?? '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target as HTMLInputElement & HTMLSelectElement;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSave) return;
    setLoading(true);
    try {
      await onSave({
        nombre: form.nombre || undefined,
        tag: form.tag || undefined,
        alias: form.alias || undefined,
        genero: form.genero || undefined,
        foto: form.foto || undefined,
        nacionalidad: form.nacionalidad || undefined,
      });
      setEdit(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <header className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">Perfil</h3>
        <div>
          {!edit ? (
            <button className="min-h-11 px-3 text-sm text-slate-600" onClick={() => setEdit(true)} type="button">
              Editar
            </button>
          ) : null}
        </div>
      </header>

      {!edit ? (
        <div className="min-w-0 break-words space-y-2 text-sm text-slate-700">
          <div>
            <strong>Nombre:</strong> {jugador.nombre}
          </div>
          {jugador.tag && (
            <div>
              <strong>Tag:</strong> @{jugador.tag}
            </div>
          )}
          <div>
            <strong>Alias:</strong> {jugador.alias ?? '—'}
          </div>
          <div>
            <strong>Género:</strong> {jugador.genero ?? '—'}
          </div>
          <div>
            <strong>Nacionalidad:</strong> {jugador.nacionalidad ?? '—'}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input id="nombre" label="Nombre" name="nombre" autoComplete="name" value={form.nombre} onChange={handleChange} />
          <Input id="tag" label="Tag (opcional)" name="tag" value={form.tag} onChange={(e) => setForm((s) => ({ ...s, tag: e.target.value.toLowerCase() }))} placeholder="ej: sofia.gonzalez" />
          <Input id="alias" label="Alias" name="alias" autoComplete="nickname" value={form.alias} onChange={handleChange} />
          <Select id="genero" label="Género" name="genero" value={form.genero} onChange={handleChange} options={GENERO_OPCIONES} />
          <Input id="nacionalidad" label="Nacionalidad" name="nacionalidad" autoComplete="off" value={form.nacionalidad} onChange={handleChange} />
          <Input
            id="foto"
            label="URL de foto" inputMode="url" autoCapitalize="none"
            name="foto"
            value={form.foto}
            onChange={handleChange}
            helperText={
              <>
                Subí la imagen a{' '}
                <a href="https://postimages.org/" target="_blank" rel="noopener noreferrer" className="underline">
                  postimages.org
                </a>{' '}
                y pegá el link "Direct link". Usá una imagen cuadrada y de buena resolución para que se vea bien en las tarjetas compartibles.
              </>
            }
          />
          <div className="flex justify-end gap-3">
            <button type="button" className="min-h-11 rounded-lg border px-4 text-sm" onClick={() => setEdit(false)}>
              Cancelar
            </button>
            <button disabled={loading} type="submit" className="min-h-11 rounded-lg bg-brand-600 px-4 text-sm text-white">
              Guardar
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default PlayerDetails;
