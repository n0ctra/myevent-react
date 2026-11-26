/**
 * Localización: ordenar la cartelera por cercanía.
 * Los eventos no guardan coordenadas; se reconoce el municipio dentro del
 * texto de `location` y se usa su punto de referencia. Las coordenadas de la
 * persona solo se usan en memoria: no se envían ni se guardan.
 */

export const MUNICIPIOS = [
  { id: 'armenia', nombre: 'Armenia', lat: 4.5339, lon: -75.6811 },
  { id: 'calarca', nombre: 'Calarcá', lat: 4.5296, lon: -75.6436 },
  { id: 'circasia', nombre: 'Circasia', lat: 4.6189, lon: -75.6358 },
  { id: 'filandia', nombre: 'Filandia', lat: 4.6747, lon: -75.6583 },
  { id: 'la-tebaida', nombre: 'La Tebaida', lat: 4.4522, lon: -75.7881 },
  { id: 'montenegro', nombre: 'Montenegro', lat: 4.5658, lon: -75.7511 },
  { id: 'quimbaya', nombre: 'Quimbaya', lat: 4.6236, lon: -75.7628 },
  { id: 'salento', nombre: 'Salento', lat: 4.6375, lon: -75.5703 },
  { id: 'pereira', nombre: 'Pereira', lat: 4.8133, lon: -75.6961 },
  { id: 'manizales', nombre: 'Manizales', lat: 5.0703, lon: -75.5138 },
];

function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Distancia en km entre dos puntos { lat, lon } (fórmula de haversine). */
export function distanciaKm(a, b) {
  const R = 6371;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "Hacienda El Ocaso, Salento" → municipio Salento (o null si no se reconoce). */
export function municipioDe(ubicacion) {
  const texto = normalizar(ubicacion);
  return (
    MUNICIPIOS.find((m) =>
      new RegExp(`(^|[^a-z])${normalizar(m.nombre)}([^a-z]|$)`).test(texto)
    ) ?? null
  );
}

/**
 * Devuelve una copia ordenada de menor a mayor distancia al origen.
 * Los eventos cuyo municipio no se reconoce quedan al final, en su orden original.
 * No modifica el arreglo recibido.
 */
export function ordenarPorCercania(eventos, origen) {
  const conDistancia = eventos.map((evento, indice) => {
    const municipio = municipioDe(evento.location);
    return {
      ...evento,
      distanciaKm: municipio ? distanciaKm(origen, municipio) : null,
      _indice: indice,
    };
  });
  conDistancia.sort((a, b) => {
    if (a.distanciaKm === null && b.distanciaKm === null) return a._indice - b._indice;
    if (a.distanciaKm === null) return 1;
    if (b.distanciaKm === null) return -1;
    return a.distanciaKm - b.distanciaKm || a._indice - b._indice;
  });
  return conDistancia.map(({ _indice, ...evento }) => evento);
}
