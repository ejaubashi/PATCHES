import { useState } from "react";

import { Icon } from "./Details";

export function Delivery({ hash, title, caption, styles }: {
  hash: string;
  title: string;
  caption: string;
  styles: Record<string, string>;
}) {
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

  async function share() {
    try {
      await navigator.share({ title, url: url.href });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setStatus("manual");
    }
  }

  return (
    <>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={copy}>
          <Icon name={status === "copied" ? "check" : "link"} />
          <span aria-live="polite">{status === "copied" ? "Link copied" : "Copy link"}</span>
        </button>
        {typeof navigator.share === "function" && (
          <button type="button" className={styles.secondary} onClick={share}>Share <Icon name="send" /></button>
        )}
      </div>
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
