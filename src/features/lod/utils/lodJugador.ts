import { esSoloDia, fechaDePartido, formatFechaPartido } from '../../../shared/utils/fechaPartido';
import type { PartidoEstado } from '../../../shared/types/modelos.generado';
import type { Lobby } from '../types';

/** Espeja overtime/src/services/lodJugadorService.js. */
export type Resultado = 'win' | 'loss' | 'draw';
type Ref = { _id: string; nombre: string };

export interface RankingLod {
  /** `null`: ranking global. */
  competencia: Ref | null;
  modalidad: string | null;
  categoria: string | null;
  rating: number;
  matchesPlayed: number;
}

export interface PartidoLod {
  _id: string;
  fecha: string;
  fechaConfirmada: boolean;
  estado: PartidoEstado;
  modalidad: string;
  categoria: string;
  lugar: string | null;
  competencia: Ref | null;
  marcadorPropio: number;
  marcadorRival: number;
  delta: number | null;
  resultado: Resultado | null;
}

export interface LobbyLod {
  _id: string;
  titulo: string;
  fecha: string;
  estado: Lobby['status'];
  modalidad: string;
  categoria: string;
  lugar: string | null;
}

export interface LodJugador {
  rankings: RankingLod[];
  partidos: PartidoLod[];
  lobbies: LobbyLod[];
}

export const RESULTADO_LABEL: Record<Resultado, string> = { win: 'Ganaste', loss: 'Perdiste', draw: 'Empataste' };

export const conSigno = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('es-AR')}`;

/** Un partido LoD o un lobby de La Plaza, con la misma forma para listarlos juntos. */
export interface EventoLod {
  id: string;
  momento: Date;
  sinHora: boolean;
  fechaTexto: string;
  titulo: string;
  detalle: string;
  /** Terminado, suspendido o cancelado. */
  cerrado: boolean;
  cancelado: boolean;
  enJuego: boolean;
  marcador: string | null;
  delta: number | null;
  resultado: Resultado | null;
  to: string;
}

const CERRADOS: PartidoEstado[] = ['finalizado', 'suspendido', 'cancelado'];

export const eventosLod = (datos: LodJugador | null): EventoLod[] => {
  if (!datos) return [];
  const partidos = datos.partidos.flatMap((p): EventoLod[] => {
    const momento = fechaDePartido(p.fecha);
    if (!momento) return [];
    return [{
      id: p._id,
      momento,
      sinHora: esSoloDia(p.fecha),
      fechaTexto: p.fechaConfirmada ? formatFechaPartido(p.fecha) : 'Fecha a confirmar',
      titulo: p.competencia?.nombre ?? 'La Plaza',
      detalle: ['LoD', p.modalidad, p.categoria, p.lugar].filter(Boolean).join(' · '),
      cerrado: CERRADOS.includes(p.estado),
      cancelado: p.estado === 'cancelado',
      enJuego: p.estado === 'en_juego',
      marcador: p.estado === 'finalizado' || p.estado === 'en_juego' ? `${p.marcadorPropio}-${p.marcadorRival}` : null,
      delta: p.delta,
      resultado: p.resultado,
      to: `/partidos/${p._id}`,
    }];
  });
  // Un lobby siempre tiene hora: pasarlo por fechaDePartido leería las 21:00 de acá como "sin hora".
  const lobbies = datos.lobbies.map((l): EventoLod => ({
    id: l._id,
    momento: new Date(l.fecha),
    sinHora: false,
    fechaTexto: new Intl.DateTimeFormat('es-AR', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).format(new Date(l.fecha)),
    titulo: l.titulo,
    detalle: ['LoD', 'La Plaza', l.modalidad, l.lugar].filter(Boolean).join(' · '),
    cerrado: false,
    cancelado: false,
    enJuego: l.estado === 'playing',
    marcador: null,
    delta: null,
    resultado: null,
    to: `/plaza/lobby/${l._id}`,
  }));
  return [...partidos, ...lobbies];
};

const inicioDelDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Lo que falta jugar, del más cercano al más lejano. Un programado de hace días no es "próximo". */
export const proximosLod = (eventos: EventoLod[], ahora = new Date()) =>
  eventos
    .filter((e) => !e.cerrado && (e.enJuego || e.momento.getTime() >= inicioDelDia(ahora)))
    .sort((a, b) => a.momento.getTime() - b.momento.getTime());

export const recientesLod = (eventos: EventoLod[]) =>
  eventos.filter((e) => e.cerrado).sort((a, b) => b.momento.getTime() - a.momento.getTime());
