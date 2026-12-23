/** A student's desk from above, drawn as shapes: squared paper, books, a pencil, a ruler and a torn lined page. */
export function DeskCover({ small = false }: { small?: boolean }) {
  const id = small ? "s" : "l";
  return (
    <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 1200 700" preserveAspectRatio={small ? "xMaxYMid slice" : "xMidYMax slice"} aria-hidden>
      <defs>
        <filter id={`torn-${id}`} x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="7" /><feDisplacementMap in="SourceGraphic" scale="22" /></filter>
        <filter id={`lift-${id}`} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#1a2030" floodOpacity="0.22" /></filter>
        <pattern id={`grid-${id}`} width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.5" /></pattern>
        <pattern id={`lines-${id}`} width="40" height="32" patternUnits="userSpaceOnUse"><path d="M0 31H40" stroke="#15181e" strokeOpacity="0.17" strokeWidth="1.5" /></pattern>
        <pattern id={`marks-${id}`} width="14" height="60" patternUnits="userSpaceOnUse"><path d="M1 0V16" stroke="#15181e" strokeOpacity="0.5" strokeWidth="1.5" /></pattern>
      </defs>
      <rect width="1200" height="700" fill={`url(#grid-${id})`} />
      {/* Torn lined page */}
      <g filter={`url(#lift-${id})`}><g transform="translate(60 40) rotate(7 1050 480)"><g filter={`url(#torn-${id})`}>
        <path d="M850 270 H1230 V760 H850Z" fill="#fff" /><path d="M870 286 H1230 V760 H870Z" fill="var(--page)" /></g><path d="M892 312 H1230 V760 H892Z" fill={`url(#lines-${id})`} /><path d="M930 306V760" stroke="#e0483a" strokeOpacity="0.55" strokeWidth="2.5" />
      </g></g>
      {/* Pencil */}
      <g filter={`url(#lift-${id})`} transform="translate(935 545) rotate(-52)">
        <rect x="0" y="-13" width="250" height="26" fill="#ffb81c" /><rect x="0" y="-4" width="250" height="8" fill="#e79a00" /><rect x="250" y="-13" width="22" height="26" fill="#c9ced6" /><rect x="272" y="-13" width="30" height="26" rx="7" fill="#f58ba8" /><path d="M0 -13L-44 0L0 13Z" fill="#f3d3a4" /><path d="M-28 -4.6L-44 0L-28 4.6Z" fill="#15181e" />
      </g>
      {/* A small banner has text on its left, so the books and ruler stay out. */}
      {!small && <>
      {/* Books */}
      <g filter={`url(#lift-${id})`} transform="rotate(-9 120 420)">
        <rect x="-70" y="330" width="290" height="380" rx="10" fill="#7a4ff0" /><rect x="-70" y="330" width="290" height="380" rx="10" fill="#fff" fillOpacity="0.12" /><rect x="196" y="338" width="14" height="364" fill="#fdfbf6" />
        <rect x="-40" y="385" width="225" height="330" rx="10" fill="#ee5537" /><rect x="-10" y="430" width="120" height="58" rx="6" fill="#fdfbf6" /><path d="M6 452H92M6 470H66" stroke="#15181e" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* Ruler */}
      <g filter={`url(#lift-${id})`} transform="translate(-105 -45) rotate(64 250 250)"><rect x="60" y="215" width="330" height="52" rx="5" fill="#fdfbf6" /><rect x="66" y="215" width="318" height="52" fill={`url(#marks-${id})`} /></g>
      </>}
    </svg>
  );
}
