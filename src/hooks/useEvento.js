import { useEffect, useState } from 'react';
import { getEvent } from '../services/eventsService';
import { idValido } from '../services/idRegistro';
import { useAuth } from '../context/useAuth';

/**
 * Lee un evento por el id de la URL.
 * - Vuelve a consultar si cambia el id, la cuenta (RLS cambia lo visible) o el intento.
 * - El resultado se guarda con los criterios que lo produjeron; si no coinciden con
 *   los actuales, el estado es 'cargando' (no se ve el evento anterior al cambiar de ruta).
 * Estados: 'invalido' | 'cargando' | 'error' | 'no-encontrado' | 'listo'.
 */
export default function useEvento(id) {
  const { user } = useAuth();
  const usuario = user?.id ?? null;
  const valido = idValido(id);
  const [revision, setRevision] = useState(0);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!valido) return;
    const control = new AbortController();
    let vigente = true;
    getEvent(id, control.signal)
      .then((evento) => {
        if (vigente) setResultado({ id, usuario, revision, evento });
      })
      .catch((error) => {
        if (vigente && !control.signal.aborted) {
          setResultado({ id, usuario, revision, error });
        }
      });
    return () => {
      vigente = false;
      control.abort();
    };
  }, [id, usuario, revision, valido]);

  const actual =
    resultado?.id === id && resultado?.usuario === usuario && resultado?.revision === revision;

  let estado;
  if (!valido) estado = 'invalido';
  else if (!actual) estado = 'cargando';
  else if (resultado.error) estado = 'error';
  else if (!resultado.evento) estado = 'no-encontrado';
  else estado = 'listo';

  return {
    estado,
    evento: estado === 'listo' ? resultado.evento : null,
    error: estado === 'error' ? resultado.error : null,
    reintentar: () => setRevision((n) => n + 1),
  };
}
