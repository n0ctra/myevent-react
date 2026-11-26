// Contrato del proyecto: la tabla `events` usa claves UUID (uuid_generate_v4()).
// El id llega desde la URL como texto; no se convierte ni se recorta.
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function idValido(id) {
  return typeof id === 'string' && uuid.test(id);
}
