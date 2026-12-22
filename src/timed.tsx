import { useEffect, useState, type ReactNode } from 'react';

export function Timed({ seconds, onTimeout, children }: { seconds: number; onTimeout: () => void; children: ReactNode }) {
  // Compare with a deadline: counting ticks drifts, and stops in a background tab.
  const [deadline] = useState(() => Date.now() + seconds * 1000);
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 250);
    return () => clearInterval(id);
  }, [deadline]);
  useEffect(() => {
    if (left === 0) onTimeout();
    // Only the clock reaching zero may trigger this, not a new callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);
  return (
    <>
      <p className="clock" role="timer">{left} s</p>
      <div className="track" aria-hidden="true"><i className="time" style={{ width: `${(left / seconds) * 100}%` }} /></div>
      {children}
    </>
  );
}
