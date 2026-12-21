import { authFetch } from '../../../shared/utils/authFetch';
import { isValidObjectId, InvalidObjectIdError } from '../../../shared/utils/validateObjectId';
import type { EquipoCompetencia } from '../../../types';

type EquipoCompetenciaQuery = {
  equipoId: string;
};

export const getParticipaciones = ({ equipoId }: EquipoCompetenciaQuery) =>
  (isValidObjectId(equipoId)
    ? authFetch<EquipoCompetencia[]>(`/equipos-competencia?equipo=${equipoId}`)
    : Promise.reject(new InvalidObjectIdError('ID inválido (cliente)')));
