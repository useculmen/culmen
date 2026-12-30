"use client";

import { timeToasts, untimed } from "@culmen/core";
import { createToaster as createQueue } from "@ui-sdk/react/toast";

export const createToaster: typeof createQueue = <Content>(
  options?: Parameters<typeof createQueue>[0],
) => timeToasts(createQueue<Content>({ ...options, duration: untimed }), options?.duration);

export const toast = createToaster();
