import { afterEach, expect, test, vi } from "vitest";
import { openMicrophone, watchMicrophones } from "./microphones.ts";

const input = (deviceId: string, label = deviceId, kind = "audioinput") => ({
  deviceId,
  label,
  kind,
});

const setup = (
  first: object[],
  query: () => Promise<unknown> = () => Promise.reject(new TypeError("Unknown permission")),
) => {
  let devices = first;
  const enumerateDevices = vi.fn(async () => devices);
  const getUserMedia = vi.fn(async () => "stream");
  const mediaDevices = Object.assign(new EventTarget(), { enumerateDevices, getUserMedia });
  vi.stubGlobal("navigator", { mediaDevices, permissions: { query } });
  return {
    enumerateDevices,
    getUserMedia,
    connect: (next: object[]) => (devices = next),
    plug: (next: object[]) => {
      devices = next;
      mediaDevices.dispatchEvent(new Event("devicechange"));
    },
  };
};

const settle = () => new Promise((resolve) => setTimeout(resolve));

afterEach(() => {
  vi.unstubAllGlobals();
});

test("lists the microphones and again when one is plugged in or out", async () => {
  const { plug, getUserMedia, enumerateDevices } = setup([
    input("built-in"),
    input("screen", "Screen", "videoinput"),
    input("speaker", "Speaker", "audiooutput"),
  ]);
  const onChange = vi.fn();
  const stop = watchMicrophones(onChange);
  await settle();
  expect(onChange.mock.calls).toEqual([[[{ id: "built-in", label: "built-in" }]]]);
  plug([input("built-in"), input("headset", "Headset")]);
  await settle();
  expect(onChange).toHaveBeenLastCalledWith([
    { id: "built-in", label: "built-in" },
    { id: "headset", label: "Headset" },
  ]);
  plug([input("built-in"), input("headset", "Headset")]);
  await settle();
  expect(onChange).toHaveBeenCalledTimes(2);
  stop();
  enumerateDevices.mockClear();
  plug([]);
  await settle();
  expect(enumerateDevices).not.toHaveBeenCalled();
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(getUserMedia).not.toHaveBeenCalled();
});

test("gives an empty list until the person allows the microphone, then the names", async () => {
  const { connect } = setup([input("", "")]);
  const onChange = vi.fn();
  const stop = watchMicrophones(onChange);
  await settle();
  expect(onChange.mock.calls).toEqual([[[]]]);
  connect([input("built-in")]);
  await openMicrophone(undefined);
  await settle();
  expect(onChange).toHaveBeenLastCalledWith([{ id: "built-in", label: "built-in" }]);
  stop();
});

test("follows a permission that the app or the browser changes", async () => {
  const permission = new EventTarget();
  const { connect, enumerateDevices } = setup([input("", "")], async () => permission);
  const onChange = vi.fn();
  const stop = watchMicrophones(onChange);
  await settle();
  connect([input("built-in")]);
  permission.dispatchEvent(new Event("change"));
  await settle();
  expect(onChange).toHaveBeenCalledTimes(2);
  stop();
  enumerateDevices.mockClear();
  connect([]);
  permission.dispatchEvent(new Event("change"));
  await openMicrophone(undefined);
  await settle();
  expect(enumerateDevices).not.toHaveBeenCalled();
  expect(onChange).toHaveBeenCalledTimes(2);
});

test("keeps the newest list when an older answer comes late, and stays quiet after a refusal", async () => {
  const { enumerateDevices, plug } = setup([]);
  const late = Promise.withResolvers<object[]>();
  enumerateDevices.mockReturnValueOnce(late.promise);
  const onChange = vi.fn();
  const stop = watchMicrophones(onChange);
  plug([input("headset")]);
  await settle();
  late.resolve([input("built-in")]);
  await settle();
  expect(onChange.mock.calls).toEqual([[[{ id: "headset", label: "headset" }]]]);
  enumerateDevices.mockRejectedValueOnce(new DOMException("", "NotAllowedError"));
  plug([]);
  await settle();
  expect(onChange).toHaveBeenCalledOnce();
  stop();
});

test("does nothing on a server or a page that has no microphones", () => {
  vi.stubGlobal("navigator", undefined);
  watchMicrophones(vi.fn())();
  vi.stubGlobal("navigator", {});
  watchMicrophones(vi.fn())();
});
