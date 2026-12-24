"use client";

import { connectionMessages } from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import { wifiOffIcon } from "@culmen/icons";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icon/icon.tsx";
import { LiveRegion } from "./live-region/live-region.tsx";
import { useMessages } from "./locale/locale.tsx";

const shownAfter = 1000;

const spokenAfter = 100;

export function ConnectionLine({
  connection = "live",
  className,
}: {
  connection: RunConnection | undefined;
  className: string;
}) {
  const { t } = useMessages(connectionMessages);
  const [shown, setShown] = useState<RunConnection>(connection === "offline" ? "offline" : "live");
  const [spoken, setSpoken] = useState<"offline" | "live">();
  const [before, setBefore] = useState(connection);
  if (before !== connection) {
    setBefore(connection);
    if (connection === "live") {
      setShown("live");
      setSpoken(spoken && "live");
    }
  }
  const latest = useRef(connection);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const stop = () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    };
    latest.current = connection;
    if (connection === "live") {
      stop();
    } else if (shown !== "live" || timer.current === undefined) {
      stop();
      timer.current = setTimeout(() => {
        timer.current = undefined;
        setShown(latest.current);
      }, shownAfter);
    }
  }, [connection, shown]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );

  useEffect(() => {
    if (shown !== "offline") return;
    const speaking = setTimeout(() => setSpoken("offline"), spokenAfter);
    return () => clearTimeout(speaking);
  }, [shown]);

  return (
    <>
      {shown !== "live" && (
        <p className={className} data-connection={shown}>
          {shown === "offline" && <Icon icon={wifiOffIcon} size="sm" decorative />}
          {t(`connection.${shown}`)}
        </p>
      )}
      {(shown !== "live" || spoken) && (
        <LiveRegion topic="connection">
          {spoken && <span key={spoken}>{t(`connection.${spoken}`)}</span>}
        </LiveRegion>
      )}
    </>
  );
}
