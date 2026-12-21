import ModalBase from '../../../../shared/components/ModalBase/ModalBase';
import { InformacionPartido } from '../InformacionPartido';

interface ModalInformacionPartidoProps {
  partidoId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

/** Versión modal del detalle del partido. El contenido vive en InformacionPartido (compartido con la ruta /partidos/:id). */
const ModalInformacionPartido = ({ partidoId, isOpen, onClose }: ModalInformacionPartidoProps) => (
  <ModalBase
    isOpen={isOpen}
    onClose={onClose}
    title="Detalles del partido"
    subtitle="Información del partido"
    size="lg"
    bodyClassName="p-0"
  >
    <div className="px-6 pb-6">
      <InformacionPartido partidoId={isOpen ? partidoId : null} />
    </div>
  </ModalBase>
);

export default ModalInformacionPartido;
