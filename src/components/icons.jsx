/* =====================================================================
   COMPONENTS / icons.jsx — iconos SVG inline.
   ===================================================================== */

const base = (p) => ({
  width: p.s || 20,
  height: p.s || 20,
  viewBox: "0 0 24 24",
  fill: "currentColor",
  "aria-hidden": "true",
});

export const Ic = {
  Play: (p) => (
    <svg {...base(p)}>
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  ),
  Pause: (p) => (
    <svg {...base(p)}>
      <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
    </svg>
  ),
  Back10: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7.5 7A7.5 7.5 0 1 1 5 14" />
      <path d="M3.5 5.5v4.5H8" />
    </svg>
  ),
  ChR: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9.5 6 6 6-6 6" />
    </svg>
  ),
  ChL: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m14.5 6-6 6 6 6" />
    </svg>
  ),
  Close: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  ),
  Note: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18V6l10-2v11" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="15" r="2.5" />
    </svg>
  ),
  Img: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m5 19 5.5-5.5 3 3L17 13l4 4" />
    </svg>
  ),
      Cross: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M12 3v18M7 8.5h10" />
    </svg>
  ),
  /* Altavoz de sonido (para el botón de inicio): parlante + ondas. */
  Speaker: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9v6h3.5L12 19V5L7.5 9H4z" />
      <path d="M16 8.5a5 5 0 0 1 0 7" />
      <path d="M18.8 6a9 9 0 0 1 0 12" />
    </svg>
  ),
  /* Escudo de seguridad (ficha de confianza del pie). */
  Shield: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
        /* Estrella clásica de 5 puntas (feedback). Usa currentColor: el color lo
           controla el CSS (.fin-star-btn / .on). Proporciones equilibradas y puntas
           nítidas para un look sobrio y reconocible en tamaño grande. */
        Star: (p) => (
          <svg {...base(p)}>
            <path d="M12 3.2l2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.6l-5.24 2.75 1-5.84-4.24-4.13 5.86-.85L12 3.2z" />
          </svg>
        ),
  Qr: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM21 14h.01M14 21h.01M18 18h3v3h-3z" />
    </svg>
  ),
  Home: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 11 9-8 9 8" />
      <path d="M5.5 9.5V21h13V9.5M9.5 21v-7h5v7" />
    </svg>
  ),
  Baptism: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.8S6.5 9 6.5 13.3a5.5 5.5 0 0 0 11 0C17.5 9 12 2.8 12 2.8Z" />
      <path d="M9.2 14.2c.4 1.5 1.3 2.2 2.8 2.4" />
      <path d="M4 21h16" />
    </svg>
  ),
  Church: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v5M9.8 5.5h4.4M4 21V10l8-5 8 5v11H4Z" />
      <path d="M8 21v-5h8v5M7 11h.01M17 11h.01" />
    </svg>
  ),
  Rosary: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="4" r="1.4" />
      <circle cx="17.5" cy="6.5" r="1.4" />
      <circle cx="19.5" cy="12" r="1.4" />
      <circle cx="16.5" cy="17" r="1.4" />
      <circle cx="7.5" cy="17" r="1.4" />
      <circle cx="4.5" cy="12" r="1.4" />
      <circle cx="6.5" cy="6.5" r="1.4" />
      <path d="M12 18.5v3M10.5 20h3" />
    </svg>
  ),
  Stations: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v8M8.5 6.5h7M5 21c1.5-4.8 4.1-7.1 7-7.1 2.4 0 4.4 1.7 5.5 5.1" />
      <circle cx="5" cy="21" r="1" />
      <path d="m15.5 21 2 2 3.5-4" />
    </svg>
  ),
  Triptych: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 5 5-2v18l-5-2V5ZM8 3h8v18H8M16 3l5 2v14l-5 2" />
      <path d="M12 7v5M9.8 9.5h4.4M11 17l1-2 1 2" />
    </svg>
  ),
  Clock: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  ),
  Gear: (p) => (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19 12a7 7 0 0 0-.15-1.45l2-1.55-2-3.45-2.35.95a7 7 0 0 0-2.5-1.45L13.6 2.6h-3.2L10 5.1a7 7 0 0 0-2.5 1.45l-2.35-.95-2 3.45 2 1.55A7 7 0 0 0 5 12c0 .49.05.97.15 1.45l-2 1.55 2 3.45 2.35-.95a7 7 0 0 0 2.5 1.45l.4 2.5h3.2l.4-2.5a7 7 0 0 0 2.5-1.45l2.35.95 2-3.45-2-1.55c.1-.48.15-.96.15-1.45Z" />
    </svg>
  ),
};

