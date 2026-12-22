import { useEffect, useRef, useState } from 'react';

export const canRecord = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

/**
 * Records the microphone into memory with MediaRecorder. Nothing is uploaded or saved:
 * the clip lives in this tab until the next answer, and is gone when you leave.
 */
export function useRecorder() {
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [clip, setClip] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const forgetClip = () => setClip((url) => { if (url) URL.revokeObjectURL(url); return null; });

  /** Asks for the microphone once per round. Returns false if the person or the browser said no. */
  const open = async () => {
    setError(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      return true;
    } catch {
      setError('The microphone is blocked, so this round runs without recording. You can allow it in the browser\'s site settings.');
      return false;
    }
  };

  const start = () => {
    forgetClip();
    if (!stream.current) return;
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream.current);
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = () => setClip(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
    r.start();
    recorder.current = r;
    setRecording(true);
  };

  const stop = () => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
    recorder.current = null;
    setRecording(false);
  };

  const close = () => {
    stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    forgetClip();
  };

  // Turn the microphone off when the person leaves the mock.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => close, []);

  return { open, start, stop, close, clip, recording, error };
}
