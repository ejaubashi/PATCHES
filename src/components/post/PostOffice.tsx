import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Icon } from "@/components/letter/Details";
import { postOnX, publicScene, type Artwork } from "@/domain/post";
import { makePrint, type Format } from "./export";
import { ObjectPrint } from "./Objects";
import s from "./post.module.css";

type Props = {
  art: Artwork;
  paper: boolean;
  personal: string;
  title: string;
  onClose: () => void;
};

type Print = { file: File; url: string; share: boolean };
type Half = "Both" | "Departure" | "Destination";

function PrintRoom({ art, paper, format }: Pick<Props, "art" | "paper"> & { format: Format }) {
  const [print, setPrint] = useState<Print>();
  const [progress, report] = useState(0);
  const [failed, setFailed] = useState(false);
  const [shareError, setShareError] = useState(false);

  useEffect(() => {
    const job = new AbortController();
    let url = "";
    makePrint(art, paper, format, report, job.signal).then(file => {
      if (job.signal.aborted) return;
      url = URL.createObjectURL(file);
      let share = false;
      try {
        share = !!navigator.share && !!navigator.canShare?.({ files: [file] });
      } catch {
        // Downloads still work when a browser blocks sharing.
      }
      setPrint({ file, url, share });
    }).catch(() => {
      if (!job.signal.aborted) setFailed(true);
    });
    return () => {
      job.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [art, format, paper]);

  async function shareFile() {
    if (!print) return;
    try {
      await navigator.share({ files: [print.file] });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setShareError(true);
    }
  }

  if (failed) return (
    <p className={s.problem} role="alert">
      {format === "film" ? "This browser couldn’t make the film. Go back to try a poster." :
        "This browser couldn’t print the poster. Go back to copy the art link."}
    </p>
  );
  if (!print) return (
    <div className={s.working} role="status">
      <ObjectPrint kind={format === "film" ? "film" : "photo"} />
      {format === "film" ? "Developing film…" : "Printing…"}
      <progress value={progress} max="1" aria-label="Export progress" />
    </div>
  );
  const extension = print.file.type.split("/")[1].toUpperCase();
  return (
    <>
      {format === "film" ?
        <video playsInline muted controls loop className={s.media} src={print.url} aria-label="Preview your film" /> :
        <Image unoptimized className={s.media} src={print.url} alt="Preview of your poster" width={1080} height={1350} />}
      <div className={s.options}>
        <a download={print.file.name} href={print.url} className={s.save}>Save {extension} ↓</a>
        {print.share && <button type="button" onClick={shareFile}>Share file <Icon name="send" size={16} /></button>}
      </div>
      <p className={s.note} role="status">
        {shareError ? "Sharing didn’t work. Save the file to your device instead." :
          extension === "WEBM" ? "This browser exports WebM. Some apps need MP4. You can also save a poster." :
            "Save to your device, then add it to Instagram or TikTok."}
      </p>
    </>
  );
}

function Edition({ art, paper, format }: Pick<Props, "art" | "paper"> & { format: Format }) {
  const [half, choose] = useState<Half>("Both");
  const pair = art.kind === "train" && art.to;
  const subject: Artwork = pair && half !== "Both" ?
    { kind: "train", from: half === "Departure" ? art.from : pair } : art;

  return (
    <>
      {pair && <div className={s.halves} role="group" aria-label="Scenery">
        {(["Both", "Departure", "Destination"] as const).map(part => (
          <button type="button" key={part} aria-pressed={half === part} onClick={() => choose(part)}>{part}</button>
        ))}
      </div>}
      <PrintRoom key={half} art={subject} paper={paper} format={format} />
    </>
  );
}

function Counter({ art, personal, title, print }: Pick<Props, "art" | "personal" | "title"> & {
  print: (format: Format) => void;
}) {
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState("");
  const native = typeof navigator.share === "function";
  const current = window.location.href;

  async function copy(kind: "personal" | "art") {
    const url = kind === "personal" ? personal : publicScene(art, current);
    setManual("");
    try {
      await navigator.clipboard.writeText(url);
      setStatus(kind === "personal" ? "Personal link copied" : "Art link copied");
    } catch {
      setStatus("Select the link to copy it");
      setManual(url);
    }
  }
  async function envelope() {
    if (!native) return copy("personal");
    try {
      await navigator.share({ title, url: personal });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setStatus("Select the link to copy it");
        setManual(personal);
      }
    }
  }
  return (
    <>
      <div className={s.objects}>
        <button type="button" onClick={envelope}>
          <ObjectPrint kind="envelope" />
          {native ? "Send link" : "Copy link"}<span>Personal</span>
        </button>
        <button type="button" onClick={() => print("film")}>
          <ObjectPrint kind="film" />Make film<span>8 sec · 9∶16</span>
        </button>
        <button type="button" onClick={() => print("poster")}>
          <ObjectPrint kind="photo" />Print poster<span>PNG · 4∶5</span>
        </button>
        <Link href="/tickets/" target="_blank" rel="noreferrer">
          <ObjectPrint kind="ticket" />{art.kind === "train" ? "New journey" : "Two Tickets"}<span>For two ↗</span>
        </Link>
      </div>
      <p className={s.note}>
        {art.kind === "train" ? "The envelope includes any signatures. Anyone with the link can see them." :
          "Only the envelope carries your message. Anyone with that link can read it."}
      </p>
      <div className={s.public}>
        <strong>Scenery only</strong>
        <div className={s.options}>
          <button type="button" onClick={() => copy("art")}>
            <Icon name="link" size={16} />Copy art link
          </button>
          <a target="_blank" rel="noreferrer" href={postOnX(art, current)}>Post on X
            <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.8" fill="none">
              <path d="M3 13 13 3M4 3h9v9" />
            </svg>
          </a>
        </div>
      </div>
      <div role="status" className={s.feedback}>{status}</div>
      {manual && <input readOnly className={s.manual} aria-label="Link to copy" value={manual}
        onFocus={event => event.currentTarget.select()} />}
    </>
  );
}

export function PostOffice({ art, paper, personal, title, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [format, print] = useState<Format | null>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useLayoutEffect(() => {
    dialog.current!.scrollTop = 0;
    heading.current!.focus({ preventScroll: true });
  }, [format]);

  return (
    <dialog ref={dialog} className={s.office} aria-labelledby="office-title"
      onCancel={event => { event.stopPropagation(); event.preventDefault(); onClose(); }}>
      <div className={s.bar}>
        {format && <button type="button" onClick={() => print(null)} aria-label="Back to post office">
          <Icon name="back" size={21} />
        </button>}
        <span>PATCHES ✦ BY AIR</span>
        <button type="button" aria-label="Close post office" onClick={onClose}>×</button>
      </div>
      <h3 ref={heading} id="office-title" tabIndex={-1} className={s.heading}>
        {format === "film" ? <>Pocket <em>film</em></> : format === "poster" ?
          <>Paper <em>poster</em></> : <>Paper <em>Post Office</em></>}
      </h3>
      {format ? <Edition art={art} paper={paper} format={format} /> :
        <Counter art={art} personal={personal} title={title} print={print} />}
    </dialog>
  );
}
