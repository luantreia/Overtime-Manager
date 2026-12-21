// Permiso por fila para resolver una solicitud (aprobar o rechazar). Lo decide el backend
// (GET /solicitudes-edicion/:id/aprobadores) y lo comparten los botones de la misma fila.

import { useEffect, useState } from 'react';
import { getSolicitudAprobadores } from '../../solicitudes/services/solicitudesEdicionService';
import type { ISolicitudEdicion } from '../../solicitudes/types/solicitudesEdicion';

/** id del texto del motivo, para que los botones lo enlacen con aria-describedby. */
export const motivoId = (solicitudId: string) => `motivo-${solicitudId}`;

export interface PermisoResolver {
  /** null mientras se consulta; false si no puede o no está pendiente. */
  puede: boolean | null;
  /** Por qué no puede, en palabras (lo arma el backend). */
  motivo: string | null;
  cargando: boolean;
}

type Resultado = { puedeAprobar: boolean; motivo: string | null };
type Entrada = { promesa: Promise<Resultado>; usos: number };

// Una consulta por solicitud mientras haya filas montadas que la usen. Al desmontar la última,
// se libera: así un permiso cacheado no sobrevive a un cambio de sesión.
const entradas = new Map<string, Entrada>();

const consultar = (id: string): Promise<Resultado> =>
  getSolicitudAprobadores(id).then((res) => ({
    puedeAprobar: Boolean(res.puedeAprobar),
    motivo: (res as { motivo?: string | null }).motivo ?? null,
  }));

export function usePuedeResolver(solicitud: Pick<ISolicitudEdicion, '_id' | 'estado'>): PermisoResolver {
  const id = solicitud._id;
  const pendiente = solicitud.estado === 'pendiente';
  const [permiso, setPermiso] = useState<PermisoResolver>({
    puede: pendiente ? null : false,
    motivo: null,
    cargando: pendiente,
  });

  useEffect(() => {
    if (!pendiente) {
      setPermiso({ puede: false, motivo: null, cargando: false });
      return;
    }

    let entrada = entradas.get(id);
    if (!entrada) {
      entrada = { promesa: consultar(id), usos: 0 };
      entradas.set(id, entrada);
    }
    const compartida = entrada;
    compartida.usos += 1;

    let activo = true;
    setPermiso((prev) => ({ ...prev, cargando: true }));
    compartida.promesa
      .then((res) => {
        if (activo) setPermiso({ puede: res.puedeAprobar, motivo: res.motivo, cargando: false });
      })
      .catch(() => {
        if (activo) setPermiso({ puede: false, motivo: null, cargando: false });
      });

    return () => {
      activo = false;
      compartida.usos -= 1;
      if (compartida.usos === 0 && entradas.get(id) === compartida) entradas.delete(id);
    };
  }, [id, pendiente]);

  return permiso;
}
