"use client";

import { useEffect, useRef, useState } from "react";
import { AUDIO_RATE, AUDIO_SECONDS, makeWav } from "@/domain/intake/audio";

type Capture = { context: AudioContext; stream?: MediaStream; node?: AudioWorkletNode; timer?: number };
const capacity = AUDIO_RATE * AUDIO_SECONDS;
const messages: Record<string, string> = {
  disabled: "Groq transcription is unavailable here. You can type or use browser dictation.",
  rate_limit: "The recording request limit was reached. Try again after the UTC day changes, or continue typing.",
  budget_exhausted: "Today’s transcription budget is unavailable. Continue typing or try again after midnight UTC.",
  provider_quota: "Groq’s quota was reached. Try again later or continue typing.",
  provider_error: "Groq could not return a usable transcript. You can try a new recording or continue typing.",
};

function release(capture: Capture | null) {
  if (!capture) return;
  window.clearTimeout(capture.timer);
  capture.stream?.getTracks().forEach(track => track.stop());
  capture.node?.port.close();
  capture.node?.disconnect();
  void capture.context.close().catch(() => undefined);
}

export function RecordedTranscription({ remaining, disabled, accept }: {
  remaining: number; disabled: boolean; accept(text: string): void;
}) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [stage, setStage] = useState<"idle" | "permission" | "recording" | "ready" | "uploading" | "review">("idle");
  const [audio, setAudio] = useState<ArrayBuffer | null>(null);
  const [consent, setConsent] = useState(false);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const captureRef = useRef<Capture | null>(null);
  const pending = useRef<AbortController | null>(null);
  const finish = useRef<(() => void) | null>(null);

  useEffect(() => {
    const check = new AbortController();
    void fetch("/api/transcription", { signal: check.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (!check.signal.aborted) setAvailable(result?.enabled === true); })
      .catch(() => { if (!check.signal.aborted) setAvailable(false); });
    return () => {
      check.abort();
      pending.current?.abort();
      const capture = captureRef.current;
      captureRef.current = null;
      finish.current = null;
      release(capture);
    };
  }, []);

  function clear() {
    pending.current?.abort();
    pending.current = null;
    const capture = captureRef.current;
    captureRef.current = null;
    finish.current = null;
    release(capture);
    setAudio(null);
    setText("");
    setConsent(false);
    setMessage("");
    setStage("idle");
  }

  async function start() {
    if (captureRef.current || !available || disabled || remaining < 1) return;
    setMessage("");
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext || !window.AudioWorkletNode) {
      setMessage("Recording is unavailable in this browser. You can type your description.");
      return;
    }
    setStage("permission");
    let capture: Capture | undefined;
    try {
      const context = new AudioContext({ sampleRate: AUDIO_RATE });
      capture = { context };
      const active = capture;
      captureRef.current = active;
      // Resume while the click still supplies transient user activation.
      void context.resume().catch(() => undefined);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
      if (captureRef.current !== active) { stream.getTracks().forEach(track => track.stop()); return; }
      active.stream = stream;
      if (context.sampleRate !== AUDIO_RATE) throw new Error("Unsupported sample rate");
      await context.audioWorklet.addModule("/transcription-capture.js");
      if (captureRef.current !== active) return;
      const node = new AudioWorkletNode(context, "tokenyield-capture", { numberOfOutputs: 0 });
      active.node = node;
      const samples = new Int16Array(capacity);
      let length = 0;
      finish.current = () => {
        if (captureRef.current !== active) return;
        captureRef.current = null;
        finish.current = null;
        release(active);
        if (!length) { setStage("idle"); setMessage("The browser recorded no audio. You can continue typing."); return; }
        setAudio(makeWav(samples.subarray(0, length)));
        setStage("ready");
      };
      node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        if (captureRef.current !== active) return;
        for (let i = 0; i < data.length && length < capacity; i++) {
          samples[length++] = Math.round(Math.max(-1, Math.min(1, data[i])) * 32767);
        }
        if (length === capacity) finish.current?.();
      };
      stream.getAudioTracks().forEach(track => track.addEventListener("ended", () => {
        if (captureRef.current === active) finish.current?.();
      }, { once: true }));
      context.createMediaStreamSource(stream).connect(node);
      active.timer = window.setTimeout(() => finish.current?.(), AUDIO_SECONDS * 1000);
      setStage("recording");
    } catch (error) {
      if (capture && captureRef.current !== capture) return;
      clear();
      setMessage(error instanceof DOMException && error.name === "NotAllowedError" ?
        "Microphone access was denied. Check browser and Windows permissions, or continue typing." :
        "Microphone recording could not start. Check the device or continue typing.");
    }
  }

  async function send() {
    if (!audio || !consent || disabled || pending.current || remaining < 1) return;
    const upload = new AbortController();
    pending.current = upload;
    setAudio(null);
    setConsent(false);
    setMessage("");
    setStage("uploading");
    try {
      const response = await fetch("/api/transcription", {
        method: "POST", headers: { "Content-Type": "audio/wav", "X-TokenYield-Audio-Consent": "yes" },
        body: audio, signal: upload.signal,
      });
      const result = await response.json();
      if (upload.signal.aborted) return;
      if (!response.ok || result.code !== "ok" || typeof result.text !== "string") {
        setMessage(messages[result.code] ?? "Transcription is unavailable. You can continue typing.");
        setStage("idle");
        return;
      }
      setText(result.text.slice(0, remaining));
      setStage("review");
    } catch {
      if (!upload.signal.aborted) {
        setMessage("Transcription could not finish. You can continue typing.");
        setStage("idle");
      }
    } finally {
      if (pending.current === upload) pending.current = null;
    }
  }

  if (available === false) return <p className="opt-muted">Groq recording is currently unavailable. Browser dictation and typing are separate options.</p>;
  if (available === null) return <p role="status">Checking recording availability…</p>;
  return <div className="voice-review">
    <p className="opt-muted">Record up to {AUDIO_SECONDS} seconds. Audio stays in this tab until you send it. Groq receives the audio for transcription. Avoid secrets and personal details.</p>
    {stage === "idle" && <div><button type="button" className="action action--secondary" disabled={disabled || remaining < 1} onClick={start}>Start microphone recording</button></div>}
    {stage === "permission" && <p role="status">Waiting for microphone permission…</p>}
    {stage === "recording" && <div className="toolbar"><span role="status">Recording…</span>
      <button type="button" className="action action--secondary" onClick={() => finish.current?.()}>Stop recording</button></div>}
    {stage === "ready" && <>
      <label className="report-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
        I authorize sending this recording to Groq for transcription.</label>
      <div><button type="button" className="action action--secondary" disabled={!consent || disabled || remaining < 1} onClick={send}>Send audio to Groq</button></div>
    </>}
    {stage === "uploading" && <p role="status">Transcribing the recording…</p>}
    {stage === "review" && <>
      <label className="opt-field">Review Groq transcript
        <textarea rows={3} maxLength={remaining} value={text} onChange={event => setText(event.target.value)} />
      </label>
      <div><button type="button" className="action action--secondary" disabled={disabled || !text.trim() || text.length > remaining}
        onClick={() => { accept(text.trim()); clear(); }}>Add Groq transcript to description</button></div>
    </>}
    {stage !== "idle" && <div><button type="button" className="action action--secondary" onClick={clear}>
      {stage === "uploading" ? "Cancel transcription" : "Discard recording or transcript"}
    </button></div>}
    {message && <p className="opt-notice" role="alert">{message}</p>}
  </div>;
}
