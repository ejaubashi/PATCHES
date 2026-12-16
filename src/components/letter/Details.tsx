import type { Letter } from "@/domain/letter";

import styles from "./letter.module.css";

const paths = {
  back: "M20 12H4m7-7-7 7 7 7",
  next: "M4 12h16m-7-7 7 7-7 7",
  left: "m14 6-6 6 6 6",
  right: "m10 6 6 6-6 6",
  pen: "m15 5 4 4M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z",
  send: "m3 10 18-7-7 18-3-8-8-3Zm8 3L21 3",
  link: "M9 15l6-6m-2-3 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-5 0M11 18l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 5 0",
  check: "m4 12 5 5L20 6",
  audio: "M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4",
  quiet: "M3 11v2m4-4v6m5-8v10m5-8v6m4-4v2",
  replay: "M4 5v6h6M4 11a8 8 0 1 1 1 6",
  city: "M3 21V10h5v11m0 0V6h6v15m-3-15V2m3 19V12h7v9M2 21h20",
  coast: "M2 15q2-2 5 0t5 0 5 0 5 0M2 20q2-2 5 0t5 0 5 0 5 0M6 11a6 6 0 0 1 12 0",
  forest: "m2 19 8-15 8 15H2Zm11-9 3-4 6 13h-4M7 10l3 2 3-2",
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

export function Stamp({ world }: { world: Letter["world"] }) {
  return (
    <div aria-hidden className={styles.stamp}>
      <svg viewBox="0 0 60 72" fill="currentColor">
        <path d="M1 1h58v70H1z" stroke="currentColor" fill="none" strokeWidth="2" />
        <path d="M4 4h52v49H4z" />
        <g fill="var(--stamp-paper)">
          <circle cx="23" cy="21" r="10" />
          <path d="m43 9 1 4 4 1-4 1-1 4-1-4-4-1 4-1zM10 26l.7 2.4L13 29l-2.3.6L10 32l-.7-2.4L7 29l2.3-.6z" />
          {world === "coast" ? (
            <path d="M35 21h9l-4.5-6zm1 2h7v4h-7zm0 6h7l3 16H33zM6 39q6-5 12 0t12 0v2q-6 5-12 0T6 41zm1 8h46v2H7z" />
          ) : world === "forest" ? (
            <path d="M6 48 20 24 33 48Zm18 0 16-28 14 28z" />
          ) : (
            <path d="M7 49V35l6-4 6 4v5h3v-6h5v-6l5-4 4 4v14h3V29l4-8 4 8v7h6v13z" />
          )}
        </g>
        <text x="30" y="65" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="bold" letterSpacing="1.3">PATCHES</text>
      </svg>
      <svg viewBox="0 0 76 41" fill="none" stroke="currentColor" strokeWidth="1">
        <circle cx="54" cy="20" r="18" /><circle cx="54" cy="20" r="14" />
        <path d="m54 11 2.2 6.5 7 .3-5.5 4.2 2 6.5-5.7-4-5.7 4 2-6.5-5.5-4.2 7-.3z" />
        {[11, 16, 21, 26, 31].map((y) => <path key={y} d={`M0 ${y}q8-5 18 0t18 0`} />)}
      </svg>
    </div>
  );
}
