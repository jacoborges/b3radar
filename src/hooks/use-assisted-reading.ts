import { useEffect, useRef, useState } from "react";
import { speechChunks } from "@/lib/assisted-reading";

type ReadingState = "idle" | "reading" | "paused";

export function useAssistedReading(active: boolean, content: string | null | undefined) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<ReadingState>("idle");
  const [rate, setRate] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const chunks = useRef<string[]>([]);
  const index = useRef(0);
  const generation = useRef(0);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    setSupported("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
  }, []);

  const stop = () => {
    generation.current += 1;
    if (utterance.current) window.speechSynthesis.cancel();
    utterance.current = null;
    setState("idle");
  };

  useEffect(() => {
    generation.current += 1;
    if (utterance.current) window.speechSynthesis.cancel();
    utterance.current = null;
    setState("idle");
    setError(null);
    return () => {
      generation.current += 1;
      if (utterance.current) window.speechSynthesis.cancel();
      utterance.current = null;
    };
  }, [active, content]);

  const speak = (speed: number) => {
    const text = chunks.current[index.current];
    if (!text) { utterance.current = null; setState("idle"); return; }
    const token = generation.current;
    const next = new SpeechSynthesisUtterance(text);
    next.lang = "pt-BR";
    next.rate = speed;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.toLowerCase() === "pt-br")
      ?? voices.find(v => v.lang.toLowerCase().startsWith("pt"));
    if (voice) next.voice = voice;
    next.onend = () => {
      if (token !== generation.current) return;
      index.current += 1;
      speak(speed);
    };
    next.onerror = () => {
      if (token !== generation.current) return;
      stop();
      setError("Não foi possível iniciar a voz. Verifique as vozes disponíveis no navegador ou dispositivo.");
    };
    utterance.current = next;
    setState("reading");
    window.speechSynthesis.speak(next);
  };

  const play = (text: string) => {
    if (!supported) return;
    setError(null);
    if (state === "paused") {
      window.speechSynthesis.resume();
      setState("reading");
      return;
    }
    stop();
    chunks.current = speechChunks(text);
    index.current = 0;
    speak(rate);
  };
  const pause = () => {
    window.speechSynthesis.pause();
    setState("paused");
  };
  const changeRate = (speed: number) => {
    setRate(speed);
    if (state === "idle") return;
    stop();
    speak(speed);
  };
  return { supported, state, rate, error, play, pause, stop, changeRate };
}