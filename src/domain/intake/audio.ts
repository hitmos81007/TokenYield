export const AUDIO_RATE = 16_000;
export const AUDIO_SECONDS = 30;
export const AUDIO_HEADER_BYTES = 44;
export const MAX_AUDIO_BYTES = AUDIO_HEADER_BYTES + AUDIO_RATE * AUDIO_SECONDS * 2;
export const TRANSCRIPTION_MODEL = "whisper-large-v3-turbo";
// $0.04 per hour × 30 seconds, rounded up to integer microUSD.
export const TRANSCRIPTION_RESERVATION = 334;

const signature = (view: DataView, offset: number, expected: string) =>
  [...expected].every((char, index) => view.getUint8(offset + index) === char.charCodeAt(0));

export function isBoundedWav(bytes: Uint8Array) {
  if (bytes.length <= AUDIO_HEADER_BYTES || bytes.length > MAX_AUDIO_BYTES || bytes.length % 2 !== 0) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return signature(view, 0, "RIFF") && view.getUint32(4, true) === bytes.length - 8 &&
    signature(view, 8, "WAVEfmt ") && view.getUint32(16, true) === 16 &&
    view.getUint16(20, true) === 1 && view.getUint16(22, true) === 1 &&
    view.getUint32(24, true) === AUDIO_RATE && view.getUint32(28, true) === AUDIO_RATE * 2 &&
    view.getUint16(32, true) === 2 && view.getUint16(34, true) === 16 &&
    signature(view, 36, "data") && view.getUint32(40, true) === bytes.length - AUDIO_HEADER_BYTES;
}

export function makeWav(samples: Int16Array) {
  const buffer = new ArrayBuffer(AUDIO_HEADER_BYTES + samples.length * 2);
  const view = new DataView(buffer);
  function write(offset: number, value: string) {
    for (const char of value) view.setUint8(offset++, char.charCodeAt(0));
  }
  write(0, "RIFF");
  view.setUint32(4, buffer.byteLength - 8, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, AUDIO_RATE, true);
  view.setUint32(28, AUDIO_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => view.setInt16(AUDIO_HEADER_BYTES + index * 2, sample, true));
  return buffer;
}
