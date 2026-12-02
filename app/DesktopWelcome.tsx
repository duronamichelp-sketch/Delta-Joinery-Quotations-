'use client';

import { useEffect, useRef, useState } from 'react';

export default function DesktopWelcome() {
  const [visible, setVisible] = useState(false);
  const showing = useRef(false);

  useEffect(() => {
    if (!window.matchMedia('(min-width: 900px)').matches) return;
    if (sessionStorage.getItem('dj_welcome_seen') === '1' && !showing.current) return;

    showing.current = true;
    sessionStorage.setItem('dj_welcome_seen', '1');
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 5000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="dj-welcome" role="status" aria-label="Welcome back Mr Dunne">
      <span className="dj-welcome-logo" aria-hidden="true">DJ</span>
      <strong>Welcome back Mr Dunne</strong>
      <style>{`
        .dj-welcome {
          position: fixed;
          right: 20px;
          bottom: 20px;
          z-index: 110;
          pointer-events: none;
          display: flex;
          align-items: center;
          gap: 12px;
          max-width: calc(100vw - 40px);
          padding: 12px 18px 12px 12px;
          border: 1px solid #dfe6df;
          border-radius: 12px;
          background: #fffefa;
          color: #123c2b;
          box-shadow: 0 8px 24px #001a1133;
        }
        .dj-welcome-logo {
          display: grid;
          place-items: center;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: #12492f;
          color: #fff;
          font-weight: 800;
        }
        @media (max-width: 899px) { .dj-welcome { display: none; } }
      `}</style>
    </div>
  );
}
