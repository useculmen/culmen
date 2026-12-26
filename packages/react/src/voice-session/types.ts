import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { RunLog } from "@culmen/core/engines/runs";
import type { VoiceSessionStatus, VoiceTransport } from "@culmen/core/engines/voice-session";
import type spec from "@culmen/core/specs/voice-session";
import type { ComponentPropsWithRef } from "react";

type VoiceSessionSpecProps = SpecProps<typeof spec>;

export interface VoiceSessionProps
  extends
    VoiceSessionSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof VoiceSessionSpecProps | "children"> {
  transport: VoiceTransport | (() => Promise<VoiceTransport>);
  log: Pick<RunLog, "report" | "state" | "subscribe">;
  runId: string;
  agent?: string | undefined;
  microphone?: string | undefined;
  captions?: boolean | undefined;
  defaultCaptions?: boolean | undefined;
  onCaptionsChange?:
    | ((captions: boolean, details: ChangeDetails<"trigger-press">) => void)
    | undefined;
  onStatusChange?: ((status: VoiceSessionStatus) => void) | undefined;
}
