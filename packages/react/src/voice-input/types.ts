import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/voice-input";
import type { ComponentPropsWithRef } from "react";

type VoiceInputSpecProps = SpecProps<typeof spec>;

export interface VoiceInputProps
  extends
    VoiceInputSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof VoiceInputSpecProps | "children"> {
  maxDuration?: number | undefined;
  microphone?: string | undefined;
  onRecord?: ((sound: Blob, duration: number) => void | Promise<void>) | undefined;
  onListen?: ((sound: AsyncIterable<Blob>, signal: AbortSignal) => Promise<void>) | undefined;
}
