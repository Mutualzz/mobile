import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { useEffect, useState } from "react";

const PREVIEW_MAX_MS = 10_000;

interface PreviewSource {
  id: string;
  uri: string;
  volume?: number | null;
  startMs?: number;
  endMs?: number;
}

export const soundPreview = {
  player: null as AudioPlayer | null,
  soundId: null as string | null,
  timeout: null as ReturnType<typeof setTimeout> | null,
  listeners: new Set<(soundId: string | null) => void>(),
  stop() {
    if (this.timeout) clearTimeout(this.timeout);
    this.timeout = null;
    try {
      this.player?.pause();
      this.player?.remove();
    } catch {
      this.player = null;
    }
    this.player = null;
    this.setSoundId(null);
  },
  toggle(source: PreviewSource) {
    if (this.soundId === source.id) {
      this.stop();
      return;
    }
    this.play(source);
  },
  play(source: PreviewSource) {
    this.stop();
    const player = createAudioPlayer(source.uri);
    player.volume = Math.min(Math.max(source.volume ?? 1, 0), 1);
    player.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish && this.player === player) this.stop();
    });
    this.player = player;
    const startMs = source.startMs ?? 0;
    const lengthMs =
      source.endMs !== undefined ? source.endMs - startMs : PREVIEW_MAX_MS;
    this.timeout = setTimeout(
      () => this.stop(),
      Math.min(lengthMs, PREVIEW_MAX_MS),
    );
    this.setSoundId(source.id);
    if (startMs > 0)
      void player.seekTo(startMs / 1000).then(() => {
        if (this.player === player) player.play();
      });
    else player.play();
  },
  setSoundId(soundId: string | null) {
    this.soundId = soundId;
    for (const listener of this.listeners) listener(soundId);
  },
};

export const usePreviewingId = () => {
  const [previewingId, setPreviewingId] = useState(soundPreview.soundId);
  useEffect(() => {
    soundPreview.listeners.add(setPreviewingId);
    return () => {
      soundPreview.listeners.delete(setPreviewingId);
    };
  }, []);
  return previewingId;
};
