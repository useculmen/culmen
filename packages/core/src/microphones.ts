import { keepEqual } from "./keep-equal.ts";

export interface Microphone {
  id: string;
  label: string;
}

const opened = new Set<() => void>();

export const openMicrophone = async (
  microphone: string | undefined,
  wanted: MediaTrackConstraints = {},
): Promise<MediaStream> => {
  const audio = microphone ? { ...wanted, deviceId: { ideal: microphone } } : wanted;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: Object.keys(audio).length > 0 ? audio : true,
  });
  for (const list of opened) list();
  return stream;
};

export function watchMicrophones(
  onChange: (microphones: readonly Microphone[]) => void,
): () => void {
  const devices = globalThis.navigator?.mediaDevices;
  if (!devices) return () => {};
  let isLive = true;
  let asked = 0;
  let known: readonly Microphone[] | undefined;
  let permission: PermissionStatus | undefined;
  const list = () => {
    const mine = ++asked;
    devices.enumerateDevices().then(
      (all) => {
        if (!isLive || mine !== asked) return;
        const next = all
          .filter(({ kind, deviceId, label }) => kind === "audioinput" && deviceId && label)
          .map(({ deviceId, label }) => ({ id: deviceId, label }));
        const kept = known ? keepEqual(known, next) : next;
        if (kept === known) return;
        known = kept;
        onChange(kept);
      },
      () => {},
    );
  };
  opened.add(list);
  devices.addEventListener("devicechange", list);
  navigator.permissions?.query({ name: "microphone" }).then(
    (status) => {
      if (!isLive) return;
      permission = status;
      status.addEventListener("change", list);
    },
    () => {},
  );
  list();
  return () => {
    isLive = false;
    opened.delete(list);
    devices.removeEventListener("devicechange", list);
    permission?.removeEventListener("change", list);
  };
}
