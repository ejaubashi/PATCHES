import { useState } from "react";

import { PostOffice } from "@/components/post/PostOffice";
import type { Artwork } from "@/domain/post";
import { Icon } from "./Details";

export function Delivery({ hash, title, caption, styles, art, paper }: {
  art: Artwork;
  paper: boolean;
  hash: string;
  title: string;
  caption: string;
  styles: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const url = new URL(window.location.pathname, window.location.origin);
  url.hash = hash;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={copy}>
          <Icon name={status === "copied" ? "check" : "link"} />
          <span aria-live="polite">{status === "copied" ? "Link copied" : "Copy link"}</span>
        </button>
        <button type="button" className={styles.secondary} aria-haspopup="dialog" onClick={() => setOpen(true)}>
          Post office <Icon name="send" />
        </button>
      </div>
      {open && <PostOffice art={art} paper={paper} title={title} personal={url.href} onClose={() => setOpen(false)} />}
      {status === "manual" && (
        <label className={styles.manual}>
          Select the link to copy it
          <input readOnly value={url.href} onFocus={(event) => event.target.select()} />
        </label>
      )}
      <p className={styles.help}>{caption}</p>
    </>
  );
}
