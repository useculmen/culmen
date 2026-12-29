import type { ComponentSpec } from "@culmen/core";
import { receiveA2uiMessage, type A2uiSurfaces } from "@culmen/core/adapters/a2ui";
import { readA2uiMessage } from "@culmen/core/adapters/a2ui-messages";
import {
  a2uiLogics,
  a2uiSource,
  type A2uiSource,
  type A2uiSourceOptions,
} from "@culmen/core/adapters/a2ui-source";

export interface SurfaceInput {
  messages: readonly unknown[];
  framework: A2uiSourceOptions["framework"];
  surfaceId?: string | undefined;
  name?: string | undefined;
  media?: readonly string[] | undefined;
}

export const exportSurface = (
  specs: readonly ComponentSpec[],
  { messages, framework, surfaceId, name = "", media = [] }: SurfaceInput,
): Partial<A2uiSource> & { problem?: string } => {
  const logics = a2uiLogics(specs);
  let surfaces: A2uiSurfaces = {};
  for (const [index, message] of messages.entries()) {
    const { surfaces: next, reply } = receiveA2uiMessage(surfaces, message, logics);
    const reading = readA2uiMessage(message);
    const refused = "error" in reading ? reading : reply;
    if (refused && "error" in refused)
      return { problem: `Message ${index + 1} is not valid. ${refused.error.message}` };
    surfaces = next;
  }
  const all = Object.values(surfaces);
  const wanted = all.filter(({ id }) => surfaceId === undefined || id === surfaceId);
  const [surface] = wanted;
  if (!surface || wanted.length > 1)
    return {
      problem: `Name one surface in surfaceId. There is ${all.map(({ id }) => id).join(", ") || "none"}.`,
    };
  return a2uiSource(surface, { framework, specs, name, media });
};
