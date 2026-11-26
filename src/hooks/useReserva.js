import { useEffect, useState } from 'react';
import { getReservation } from '../services/eventsService';
import { idValido } from '../services/idRegistro';
import { useAuth } from '../context/useAuth';

/**
 * Lee una reserva por el id de la URL (misma estrategia que useEvento):
 * consulta de nuevo si cambia el id, la cuenta o el intento; cancela la
 * lectura anterior y no muestra un resultado que no corresponda a los
 * criterios actuales.
 * Estados: 'invalido' | 'cargando' | 'error' | 'no-encontrado' | 'listo'.
 */
export default function useReserva(id) {
  const { user } = useAuth();
  const usuario = user?.id ?? null;
  const valido = idValido(id);
  const [revision, setRevision] = useState(0);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!valido) return;
    const control = new AbortController();
    let vigente = true;
    getReservation(id, control.signal)
      .then((reserva) => {
        if (vigente) setResultado({ id, usuario, revision, reserva });
      })
      .catch((error) => {
        if (vigente && !control.signal.aborted) setResultado({ id, usuario, revision, error });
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
  else if (!resultado.reserva) estado = 'no-encontrado';
  else estado = 'listo';

  return {
    estado,
    reserva: estado === 'listo' ? resultado.reserva : null,
    error: estado === 'error' ? resultado.error : null,
    recargar: () => setRevision((n) => n + 1),
  };
}
