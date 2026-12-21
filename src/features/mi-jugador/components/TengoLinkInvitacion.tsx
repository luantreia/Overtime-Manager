import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

/** Acepta el link completo (`.../claim/TOKEN`) o solo el token. Devuelve `null` si no parece uno. */
export const extraerTokenInvitacion = (entrada: string): string | null => {
  const texto = entrada.trim();
  const porLink = texto.match(/\/claim\/([A-Za-z0-9_-]+)/);
  if (porLink) return porLink[1];
  return /^[A-Za-z0-9_-]{16,}$/.test(texto) ? texto : null;
};

const TengoLinkInvitacion = () => {
  const navigate = useNavigate();
  const [entrada, setEntrada] = useState('');
  const [error, setError] = useState<string | null>(null);

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    const token = extraerTokenInvitacion(entrada);
    if (!token) {
      setError('No reconocemos ese link. Pegá el link completo que te pasó tu DT.');
      return;
    }
    setError(null);
    navigate(`/claim/${token}`);
  };

  return (
    <form onSubmit={enviar} className="w-full max-w-md space-y-2 text-left" noValidate>
      <label htmlFor="link-invitacion" className="block text-sm font-medium text-slate-700">
        Tengo un link de invitación
      </label>
      <div className="flex gap-2">
        <input
          id="link-invitacion"
          type="text"
          value={entrada}
          onChange={(e) => setEntrada(e.target.value)}
          placeholder="Pegá el link o el código"
          aria-describedby={error ? 'link-invitacion-error' : undefined}
          aria-invalid={error ? true : undefined}
          className="min-w-0 flex-1 rounded-lg min-h-11 border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
        />
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Continuar
        </button>
      </div>
      {error && (
        <p id="link-invitacion-error" role="alert" tabIndex={-1} className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </form>
  );
};

export default TengoLinkInvitacion;
