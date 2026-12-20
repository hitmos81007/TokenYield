"use client";

import { Mic } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Recognition = {
  continuous: boolean;
  lang: string;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
const recognitionApi = (browser: SpeechWindow) => browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
const subscribeSupport = () => () => {};
const browserSupport = () => Boolean(window.isSecureContext && recognitionApi(window));
const serverSupport = () => false;

function abortRecognition(current: Recognition | null) {
  try { current?.abort(); }
  catch { /* The browser may have closed the microphone already. */ }
}

export function VoiceInput({ remaining, disabled, accept }: { remaining: number; disabled: boolean; accept(text: string): void }) {
  const supported = useSyncExternalStore(subscribeSupport, browserSupport, serverSupport);
  const [status, setStatus] = useState<"idle" | "starting" | "listening" | "stopping">("idle");
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const session = useRef<Recognition | null>(null);
  const recording = status !== "idle";

  useEffect(() => () => {
    const current = session.current;
    session.current = null;
    abortRecognition(current);
  }, []);

  function cancel() {
    const current = session.current;
    session.current = null;
    abortRecognition(current);
    setStatus("idle");
    setTranscript("");
    setEditing(false);
    setError("");
  }

  function start() {
    const Api = recognitionApi(window);
    if (!Api || session.current || disabled || remaining <= 0) return;
    let current: Recognition;
    try { current = new Api(); }
    catch {
      setError("Browser dictation could not start. You can type instead.");
      return;
    }
    session.current = current;
    current.lang = navigator.language;
    current.continuous = true;
    current.interimResults = false;
    setStatus("starting");
    setEditing(true);
    setTranscript("");
    setError("");
    current.onstart = () => { if (session.current === current) setStatus("listening"); };
    current.onresult = event => {
      if (session.current !== current) return;
      const spoken = Array.from(event.results).slice(event.resultIndex).flatMap(result => result.isFinal ? [result[0].transcript.trim()] : []);
      setTranscript(previous => [previous, ...spoken].filter(Boolean).join(" ").slice(0, remaining));
    };
    current.onerror = event => {
      if (session.current !== current) return;
      session.current = null;
      setStatus("idle");
      abortRecognition(current);
      const permission = ["not-allowed", "service-not-allowed"].includes(event.error);
      setError(permission ? "Microphone permission was denied. You can type instead." :
        event.error === "no-speech" ? "No speech was recognized. Try again or type your description." :
        "Browser dictation is unavailable right now. You can type instead.");
    };
    current.onend = () => {
      if (session.current !== current) return;
      session.current = null;
      setStatus("idle");
    };
    try { current.start(); }
    catch {
      session.current = null;
      setStatus("idle");
      setError("Browser dictation could not start. You can type instead.");
    }
  }

  if (!supported) return <p className="opt-muted">Voice dictation is unavailable in this browser. You can type your description.</p>;
  return <div className="voice-input">
    <div className="toolbar">
      {recording ? <>
        <button type="button" className="action action--secondary" disabled={status !== "listening"} onClick={() => {
          setStatus("stopping");
          try { session.current?.stop(); }
          catch {
            abortRecognition(session.current);
            session.current = null;
            setStatus("idle");
            setError("Browser dictation ended early. Review any transcript or continue typing.");
          }
        }}>Stop dictation</button>
        <button type="button" className="action action--secondary" onClick={cancel}>Cancel dictation</button>
      </> : <button type="button" className="action action--secondary" disabled={disabled || remaining <= 0} onClick={start}>
        <Mic size={17} aria-hidden="true" /> Start dictation</button>}
    </div>
    <p className="opt-muted">Your browser may send audio to its speech service. TokenYield receives only the text you submit. Avoid confidential details.</p>
    {recording && <p role="status">{status === "starting" ? "Waiting for microphone…" : status === "stopping" ? "Finishing transcript…" : "Listening…"}</p>}
    {error && <p role="alert" className="opt-notice">{error}</p>}
    {editing && <div className="voice-review">
      <label className="opt-field">Review voice transcript
        <textarea rows={3} value={transcript} onChange={event => setTranscript(event.target.value)} maxLength={remaining} disabled={recording} />
      </label>
      {transcript.length >= remaining && <p className="opt-muted">The description limit has been reached. Shorten the transcript or existing description before adding more.</p>}
      {!recording && <div className="toolbar">
        <button type="button" className="action action--secondary" disabled={disabled || !transcript.trim() || transcript.length > remaining}
          onClick={() => { accept(transcript.trim()); cancel(); }}>Add transcript to description</button>
        <button type="button" className="action action--secondary" onClick={cancel}>Discard transcript</button>
      </div>}
    </div>}
  </div>;
}
