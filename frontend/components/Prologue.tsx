'use client';
import { useEffect } from 'react';

/** Before anything else: black, one thin line, a small year. A held silence (ma) before the dial-up. Click or any key skips it. */
export default function Prologue({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 3300);
    const skip = () => {
      window.clearTimeout(t);
      onDone();
    };
    window.addEventListener('keydown', skip);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', skip);
    };
  }, [onDone]);
  return (
    <div className="prologue" onClick={onDone} aria-hidden>
      <i className="pl-line" />
      <span className="pl-year">1998</span>
    </div>
  );
}
