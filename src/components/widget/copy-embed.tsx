"use client";

import { useState } from "react";

export function CopyEmbed({ snippet }: { snippet: string }) {
  const [message, setMessage] = useState("");
  return <div className="opt-fields">
    <label className="opt-field">Embed code<textarea rows={2} readOnly value={snippet} onFocus={event => event.target.select()} /></label>
    <div className="toolbar"><button type="button" className="action action--secondary" onClick={async () => {
      try { await navigator.clipboard.writeText(snippet); setMessage("Embed code copied."); }
      catch { setMessage("Select the code and copy it with your keyboard."); }
    }}>Copy embed code</button><span role="status">{message}</span></div>
  </div>;
}
