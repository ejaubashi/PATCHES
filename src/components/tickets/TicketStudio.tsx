"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { SceneHeader } from "@/components/chrome/SceneHeader";
import { usePaper } from "@/components/chrome/usePaper";
import { Delivery } from "@/components/letter/Delivery";
import { Icon } from "@/components/letter/Details";
import { useLetterSound } from "@/components/letter/useLetterSound";
import { noteVars } from "@/components/note/Note";
import { decodeTickets, encodeTickets, SIGNATURE_LIMIT, STATIONS, type Seat, type Station, type Tickets } from "@/domain/tickets";
import { useMediaQuery } from "@/hooks/useMediaQuery";

import { Railway } from "./Railway";
import styles from "./tickets.module.css";

const stations = { city: "Rooftops", coast: "Lighthouse", forest: "Pine woods" };

function Destination({ seat, label }: { seat: Seat; label: string }) {
  return (
    <div className={styles.destination}>
      <span className={styles.label}><Icon name={seat.station} size={16} /> {label}</span>
      <strong>{stations[seat.station]}</strong>
      {seat.signature && <bdi>{seat.signature}</bdi>}
    </div>
  );
}

function Booking({ from, choices, station, change, sign, signature, issue }: {
  from?: Seat; choices: Station[]; station: Station; change: (next: Station) => void;
  signature: string; sign: (value: string) => void; issue: () => void;
}) {
  const [tearing, setTearing] = useState(false);
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const drag = useRef<number | null>(null);
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const index = choices.indexOf(station);
  function step(direction: number) {
    change(choices[(index + direction + choices.length) % choices.length]);
  }
  function tear() {
    if (tearing) return;
    if (reduce) return issue();
    setTearing(true);
    timer.current = window.setTimeout(issue, 450);
  }
  return (
    <form className={styles.ticket} data-tear={tearing} onSubmit={event => {
      event.preventDefault();
      tear();
    }}>
      <div className={styles.pass}>
        <div className={styles.label}>
          <span>{from ? "Destination" : "Departure"}</span><span>{index + 1} / {choices.length}</span>
        </div>
        <div className={styles.select}>
          <button type="button" disabled={tearing} aria-label="Previous station" onClick={() => step(-1)}>
            <Icon name="left" size={24} />
          </button>
          <strong aria-live="polite"><Icon name={station} size={25} />{stations[station]}</strong>
          <button type="button" disabled={tearing} aria-label="Next station" onClick={() => step(1)}>
            <Icon name="right" size={24} />
          </button>
        </div>
        <label className={styles.signature}>
          <Icon name="pen" size={17} />
          <input type="text" dir="auto" autoComplete="off" disabled={tearing} aria-label="Your signature (optional)"
            placeholder="Sign here (optional)" maxLength={SIGNATURE_LIMIT} value={signature}
            onChange={event => sign(event.target.value)} />
        </label>
      </div>
      <button type="submit" className={styles.stub} disabled={tearing} aria-label={from ? "Join tickets" : "Tear ticket"}
        onPointerDown={event => {
          drag.current = event.clientX;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (drag.current === null) return;
          const distance = Math.min(68, Math.abs(event.clientX - drag.current));
          event.currentTarget.style.translate = distance * .5 + "px";
          if (distance > 48) {
            drag.current = null;
            tear();
          }
        }}
        onLostPointerCapture={event => {
          drag.current = null;
          event.currentTarget.style.removeProperty("translate");
        }}>
        <span className={styles.label}>№ 041</span>
        <svg width="35" height="27" viewBox="0 0 36 28" fill="none" stroke="currentColor"
          strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" aria-hidden>
          {from ? <path d="M1 6h34v5a3 3 0 0 0 0 6v5H1v-5a3 3 0 0 0 0-6ZM18 7v2m0 4v2m0 4v2M6 14h8l-3-3m3 3-3 3m19-3h-8l3-3m-3 3 3 3"/> :
            <><circle cx="7" cy="6" r="4.3" /><circle cx="7" cy="22" r="4.3" />
              <path d="m10 9 21 15m-21-5L31 4M20 14h2m4 0h2m4 0h2" /></>}
        </svg>
        <strong>{from ? "Join tickets" : "Tear ticket"}</strong>
        <i aria-hidden />
      </button>
    </form>
  );
}

function StationDesk({ initial, invalid }: { initial: Tickets | null; invalid: boolean }) {
  const paper = usePaper();
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [issued, setIssued] = useState<Tickets | null>(initial?.arrival ? initial : null);
  const [replay, setReplay] = useState(0);
  const [signature, sign] = useState("");
  const first = initial?.departure;
  const choices = STATIONS.filter(value => value !== first?.station);
  const [station, change] = useState<Station>(first ? choices[0] : "coast");
  const departure = issued?.departure ?? first;
  const arrival = issued?.arrival;
  const from = departure?.station ?? station;
  const to = arrival?.station ?? station;
  const sound = useLetterSound(to, !!issued);
  const heading = useRef<HTMLHeadingElement>(null);

  function issue() {
    const seat = { station, signature: signature.trim() };
    setIssued(first ? { departure: first, arrival: seat } : { departure: seat });
    if (first && !reduce) setReplay(key => key + 1);
    sound.stamp();
    heading.current?.focus({ preventScroll: true });
  }
  function edit() {
    setIssued(null);
    setReplay(0);
    heading.current?.focus({ preventScroll: true });
  }
  const route = issued && encodeTickets(issued);
  return (
    <main className={styles.studio} style={noteVars("pink")} data-paper={paper} data-issued={!!issued}>
      <Railway from={from} to={to} paper={paper} replay={replay} />
      <SceneHeader current="Tickets" paper={paper} sound={sound}>
        <Link href="/city/#41">Eli’s story <Icon name="next" size={16} /></Link>
      </SceneHeader>
      <div className={styles.intro}>
        <h1 ref={heading} tabIndex={-1}>Two <em>Tickets</em></h1>
        <p role="status">{invalid && !issued ? "This ticket link is incomplete. Start a new journey below." :
          arrival ? "One journey, made by two." :
          issued ? "Your half is ready. Send it to a friend." :
          first ? <>{first.signature ? <bdi>{first.signature}</bdi> : "A friend"} chose {stations[from]}. You pick the destination.</> :
            <>You choose the departure. <span>A friend picks the destination.</span></>}</p>
      </div>
      <div className={styles.dock}>
        {issued && route ? (
          <>
            <div className={styles.joined}>
              <Destination seat={issued.departure} label="From" />
              <div aria-hidden className={styles.punch}>✦</div>
              {arrival ? <Destination seat={arrival} label="To" /> :
                <div className={styles.destination}><span className={styles.label}>To</span><em>Their choice</em></div>}
            </div>
            <Delivery key={route} styles={styles} hash={route} title="Two Tickets · PATCHES" paper={paper}
              art={{ kind: "train", from, to: arrival?.station }}
              caption={initial?.arrival ? "Anyone with this link can see both tickets." :
                arrival ? "Send the finished link back. Anyone with it can see both tickets." :
                "Anyone with the link can see your ticket and choose a destination."} />
            <div className={styles.links}>
              {!initial?.arrival && <button type="button" onClick={edit}><Icon name="pen" size={14} /> Edit ticket</button>}
              {!arrival && <a href={route} target="_blank" rel="noreferrer">Preview invitation <Icon name="next" size={15} /></a>}
              {arrival && !reduce && <button type="button" onClick={() => setReplay(key => key + 1)}><Icon name="replay" size={15} /> Replay</button>}
              {arrival && <button type="button" onClick={() => { window.location.hash = ""; }}>Start over</button>}
            </div>
          </>
        ) : (
          <>
            <Booking from={first} choices={choices} station={station} change={change}
              signature={signature} sign={sign} issue={issue} />
            <p className={styles.fine}>{first ? "Join both halves, then send the journey back." :
              "Tap or drag the pink stub to invite a friend."}</p>
          </>
        )}
      </div>
    </main>
  );
}

function subscribe(visit: () => void) {
  window.addEventListener("hashchange", visit);
  return () => window.removeEventListener("hashchange", visit);
}

export function TicketStudio() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  if (hash === null) return <main className={styles.studio} aria-busy="true" />;
  const ticket = decodeTickets(hash);
  return <StationDesk key={hash} initial={ticket} invalid={!!hash && !ticket} />;
}
