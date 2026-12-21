// Exportaciones centralizadas de componentes UI que siguen en uso (Input y Select).
// Se quitaron los demás (Modal, Table, Card, Badge, Spinner, Textarea, Button, FilterControls,
// ErrorBoundary, SelectDropdown y los Solicitud*): no tenían importadores o apuntaban a rutas
// inexistentes. Los controles compartidos viven en overtime-kit.

export { default as Input } from './Input/Input';
export { default as Select } from './Select/Select';
