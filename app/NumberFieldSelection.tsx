'use client';

import { useEffect } from 'react';

export default function NumberFieldSelection() {
  useEffect(() => {
    let frame = 0;
    const cancelSelection = () => cancelAnimationFrame(frame);

    function selectNumber(event: FocusEvent) {
      const field = event.target;
      if (!(field instanceof HTMLInputElement) || field.readOnly || !field.value ||
          !field.matches('input[type="number"], input[type="text"][inputmode="decimal"]')) return;

      const value = field.value;
      field.select();

      // Some browsers place the caret after the tap that focused the field.
      cancelSelection();
      frame = requestAnimationFrame(() => {
        if (document.activeElement === field && field.value === value) field.select();
      });
    }

    document.addEventListener('focusin', selectNumber);
    document.addEventListener('beforeinput', cancelSelection);
    return () => {
      document.removeEventListener('focusin', selectNumber);
      document.removeEventListener('beforeinput', cancelSelection);
      cancelSelection();
    };
  }, []);

  return null;
}
