import test from 'node:test';
import assert from 'node:assert/strict';
import { idValido } from './idRegistro.js';

test('acepta UUID como los que genera la tabla events', () => {
  assert.equal(idValido('fa7391d5-7bb0-444d-9ec7-9924c400861b'), true);
  assert.equal(idValido('FA7391D5-7BB0-444D-9EC7-9924C400861B'), true);
});

test('rechaza entradas que no corresponden al contrato', () => {
  // Llegan como texto desde la URL. No aceptamos coerción ni valores parciales.
  for (const entrada of [
    undefined,
    null,
    24,
    '24',
    '',
    'nuevo',
    ' fa7391d5-7bb0-444d-9ec7-9924c400861b ',
    'fa7391d5-7bb0-444d-9ec7-9924c400861',
    'fa7391d5-7bb0-444d-9ec7-9924c400861b-extra',
  ]) {
    assert.equal(idValido(entrada), false, `debería rechazar ${JSON.stringify(entrada)}`);
  }
});
