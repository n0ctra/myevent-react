import { useState } from 'react';

// Preferencia del dispositivo (no identifica a nadie): puede quedar al cerrar sesión.
const CLAVE = 'myevent:vista-compacta:v1';

function leerPreferencia() {
  try {
    // Solo reconocemos los valores que guardamos aquí.
    return window.localStorage.getItem(CLAVE) === '1';
  } catch {
    return false;
  }
}

/** Vista compacta de la cartelera (sin imágenes ni descripción), guardada en localStorage. */
export default function useVistaCompacta() {
  const [compacta, setCompacta] = useState(leerPreferencia);

  function alternar() {
    const siguiente = !compacta;
    setCompacta(siguiente);
    try {
      window.localStorage.setItem(CLAVE, siguiente ? '1' : '0');
    } catch {
      // Sin acceso al almacenamiento, la preferencia vive en memoria.
    }
  }

  return { compacta, alternar };
}
