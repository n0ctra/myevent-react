import { useState } from 'react';

/**
 * Hook personalizado: encapsula un booleano que puede alternarse.
 * Uso:
 *   const saved = useToggle(false);
 *   saved.value   // boolean actual
 *   saved.toggle() // alterna
 *   saved.setTrue()
 *   saved.setFalse()
 */
export default function useToggle(initialValue = false) {
  const [value, setValue] = useState(initialValue);

  const toggle = () => setValue((v) => !v);
  const setTrue = () => setValue(true);
  const setFalse = () => setValue(false);

  return { value, toggle, setTrue, setFalse };
}