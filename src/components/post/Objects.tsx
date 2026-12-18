import { noteVars } from "@/components/note/Note";

const objects = {
  envelope: (
    <g transform="rotate(-8 52 38)" style={noteVars("yellow")}>
      <path d="M9 29 49 5q3-2 6 0l40 24v41H9Z" fill="#d2c5ad" />
      <path d="M20 14h64v48H20Z" fill="#fffdf3" />
      <path d="M29 24h34m-34 7h45m-45 7h25" />
      <path d="M9 29 52 52 95 29v41H9Z" fill="#e1d8c6" />
      <path d="m9 70 43-27 43 27Z" fill="#fffaf0" />
      <path d="M40 39h24v18l-6 6H40Z" fill="var(--note)" />
      <path d="M58 62v-5h6M47 48q2-4 5 0 6-5 5 1l-5 6q-7-5-5-7Z" />
    </g>
  ),
  film: (
    <g transform="rotate(8 52 38)" style={noteVars("orange")}>
      <path d="M6 11h92v56H6Z" fill="#242225" />
      <path d="M7 17h90M7 61h90" stroke="#fff9ed" strokeDasharray="5 5" strokeWidth="4" />
      <path d="M6 23h18v32H6Zm24 0h44v32H30Zm50 0h18v32H80Z" fill="#595c68" />
      <circle cx="60" cy="33" r="8" fill="var(--note)" stroke="none" />
      <path d="m7 39 17 10v6H7Zm23 8 15-12 15 11 14-7v16H30Zm50-8 9 6 9-5v15H80Z" fill="#ebe4cf" />
      <path d="M30 50q14-7 44 2v3H30Z" fill="#19171d" />
    </g>
  ),
  photo: (
    <g transform="rotate(6 52 40)" style={noteVars("cyan")}>
      <path d="M23 6h60v67H23Z" fill="#e1cda8" transform="rotate(-19 52 40)" />
      <path d="M21 4h62v69H21Z" fill="#fffefb" />
      <path d="M27 10h50v47H27Z" fill="#383641" />
      <circle cx="45" cy="26" r="11" fill="#fffced" stroke="none" />
      <path d="M27 43q12-9 24-1t26-3v18H27Z" fill="var(--note)" />
      <path d="M27 45q13-8 24 0t26-3v15H27Z" fill="#fffdf1" />
      <path d="M59 39h8l-1-11h-6Zm0-14 4-5 4 5Zm-2 16q5-4 12-1l-1 4Z" fill="#fffae8" />
      <path d="M31 49h10m3 4h14m-20-5h9m19 2h7M44 65q3-5 5 0 2 3 6-2t4 2" />
    </g>
  ),
  ticket: (
    <g transform="rotate(-10 52 39)" style={noteVars("pink")}>
      <path d="M8 16h88v14a8 8 0 0 0 0 16v14H8V46a8 8 0 0 0 0-16Z" fill="var(--note)" />
      <path d="M8 16h60v44H8V46a8 8 0 0 0 0-16Z" fill="#ffe4eb" stroke="none" />
      <path d="M68 16v44" strokeDasharray="3 4" />
      <path d="m35 22 3 8 8 1-7 5 3 8-7-5-7 5 3-8-7-5 8-1Z" fill="var(--note)" />
      <path d="M23 51h34M49 29h10m-10 5h10m-10 5h6m20-13v23m4-23v23m3-23v23m4-23v23" />
    </g>
  ),
};

export function ObjectPrint({ kind }: { kind: keyof typeof objects }) {
  return (
    <svg aria-hidden viewBox="0 0 104 80" width="104" height="80" fill="none" stroke="#2b2724"
      strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">{objects[kind]}</svg>
  );
}
