import { useState } from 'react';

/**
 * Favoritos locales ligados a la cuenta: una clave por usuario.
 * Regla del producto: son un borrador del navegador y se descartan al cerrar
 * sesión (ver borrarFavoritos). Quien usa el Hook debe remontarse con
 * key={userId} para no mostrar los favoritos de otra cuenta.
 */
const prefijo = 'myevent:favoritos:';

function leer(userId) {
  if (!userId) return [];
  try {
    const crudo = JSON.parse(window.localStorage.getItem(prefijo + userId) ?? '[]');
    return Array.isArray(crudo) ? crudo.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function useFavoritos(userId) {
  const [ids, setIds] = useState(() => leer(userId));

  function alternar(eventId) {
    if (!userId) return;
    const siguiente = ids.includes(eventId)
      ? ids.filter((x) => x !== eventId)
      : [...ids, eventId];
    setIds(siguiente);
    try {
      window.localStorage.setItem(prefijo + userId, JSON.stringify(siguiente));
    } catch {
      // Sin almacenamiento, los favoritos viven solo en memoria.
    }
  }

  return {
    habilitado: Boolean(userId),
    esFavorito: (eventId) => ids.includes(eventId),
    alternar,
  };
}

/** Elimina solo la clave de esa cuenta (nunca localStorage.clear()). */
export function borrarFavoritos(userId) {
  if (!userId) return;
  try {
    window.localStorage.removeItem(prefijo + userId);
  } catch {
    // Si falla, la clave es por cuenta y no se reutiliza para otra.
  }
}
