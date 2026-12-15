"use client";

import { Copy, Share2 } from "lucide-react";
import { useId, useRef, useState } from "react";

export function ShareLink({ url }: { url: string }) {
  const input = useRef<HTMLInputElement>(null);
  const linkId = useId();
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      input.current?.focus();
      input.current?.select();
      setMessage("The link is selected. Use your device’s copy command.");
    }
  }

  async function share() {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: "TokenYield optimization report", url });
      setMessage("Share options opened.");
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) await copy();
    }
  }

  return <div className="share-link opt-field">
    <label htmlFor={linkId}>Public report link</label>
    <input ref={input} id={linkId} readOnly value={url} />
    <div className="report-form-actions">
      <button type="button" className="action action--secondary" onClick={copy}><Copy size={17} aria-hidden="true" /> Copy link</button>
      <button type="button" className="action action--secondary" onClick={share}><Share2 size={17} aria-hidden="true" /> Share link</button>
    </div>
    <small role="status">{message}</small>
  </div>;
}
