import { authFetch } from '../../../shared/utils/authFetch';
import type { Usuario } from '../../../types';

type UpdateUsuarioPayload = Partial<Pick<Usuario, 'nombre' | 'email'>>;

type UpdatePasswordPayload = {
  passwordActual: string;
  passwordNueva: string;
};

// PUT /api/usuarios/actualizar sólo persiste `nombre` (cambiar el email requiere verificación
// y no tiene endpoint todavía): se manda sólo eso para no fingir que el email se guarda.
export const actualizarUsuario = ({ nombre }: UpdateUsuarioPayload) =>
  authFetch<{ mensaje: string; nombre: string; email: string; rol: string }>('/usuarios/actualizar', {
    method: 'PUT',
    body: { nombre },
  });

export const cambiarPassword = (payload: UpdatePasswordPayload) =>
  authFetch<void>('/usuarios/password', {
    method: 'PATCH',
    body: payload,
  });
