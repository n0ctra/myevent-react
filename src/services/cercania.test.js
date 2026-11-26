import test from 'node:test';
import assert from 'node:assert/strict';
import { distanciaKm, municipioDe, ordenarPorCercania, MUNICIPIOS } from './cercania.js';

const porId = (id) => MUNICIPIOS.find((m) => m.id === id);

test('la distancia de un punto a sí mismo es 0', () => {
  assert.equal(distanciaKm(porId('armenia'), porId('armenia')), 0);
});

test('Armenia–Pereira está a unos 31 km en línea recta', () => {
  const d = distanciaKm(porId('armenia'), porId('pereira'));
  assert.ok(d > 28 && d < 34, `distancia obtenida: ${d}`);
});

test('la distancia es simétrica', () => {
  const ida = distanciaKm(porId('salento'), porId('quimbaya'));
  const vuelta = distanciaKm(porId('quimbaya'), porId('salento'));
  assert.equal(ida, vuelta);
});

test('reconoce el municipio dentro del texto del lugar', () => {
  assert.equal(municipioDe('Hacienda El Ocaso, Salento')?.id, 'salento');
  assert.equal(municipioDe('Mirador de Filandia, Quindío')?.id, 'filandia');
  // Sin tilde y en mayúsculas también coincide.
  assert.equal(municipioDe('PARQUE PRINCIPAL, CALARCA')?.id, 'calarca');
  assert.equal(municipioDe('Por definir'), null);
  assert.equal(municipioDe(undefined), null);
});

test('no confunde un municipio con parte de otra palabra', () => {
  assert.equal(municipioDe('Calle Armenianos 12'), null);
});

test('ordena por cercanía y deja al final los lugares desconocidos', () => {
  const eventos = [
    { id: 'a', location: 'Centro, Pereira' },
    { id: 'b', location: 'Lugar secreto' },
    { id: 'c', location: 'Plaza, Armenia' },
    { id: 'd', location: 'Mirador de Filandia' },
  ];
  const ordenados = ordenarPorCercania(eventos, porId('armenia'));
  assert.deepEqual(ordenados.map((e) => e.id), ['c', 'd', 'a', 'b']);
  assert.equal(ordenados[0].distanciaKm, 0);
  assert.equal(ordenados[3].distanciaKm, null);
});

test('no modifica el arreglo original', () => {
  const eventos = [
    { id: 'x', location: 'Pereira' },
    { id: 'y', location: 'Armenia' },
  ];
  const copia = structuredClone(eventos);
  ordenarPorCercania(eventos, porId('armenia'));
  assert.deepEqual(eventos, copia);
});
