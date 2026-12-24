import { createEffect, createSignal, onCleanup, Show, untrack } from "solid-js";
import { connectionMessages } from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import { wifiOffIcon } from "@culmen/icons";
import { Icon } from "./icon/icon.tsx";
import { LiveRegion } from "./live-region/live-region.tsx";
import { useMessages } from "./locale/locale.tsx";

const shownAfter = 1000;

const spokenAfter = 100;

export function ConnectionLine(props: { connection: RunConnection | undefined; class: string }) {
  const { t } = useMessages(connectionMessages);
  const initial = untrack(() => (props.connection === "offline" ? "offline" : "live"));
  const [shown, setShown] = createSignal<RunConnection>(initial);
  const [spoken, setSpoken] = createSignal<RunConnection>();
  const [wasShown, setWasShown] = createSignal(initial === "offline");

  let latest: RunConnection = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wait = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      setShown(latest);
      setWasShown(true);
    }, shownAfter);
  };
  onCleanup(() => clearTimeout(timer));

  createEffect(
    () => props.connection ?? "live",
    (connection) => {
      latest = connection;
      if (connection === "live") {
        clearTimeout(timer);
        timer = undefined;
        setShown("live");
        if (untrack(spoken) === "offline") setSpoken("live");
      } else if (untrack(shown) !== "live" || timer === undefined) wait();
    },
  );

  createEffect(shown, (connection) => {
    if (connection !== "offline") return;
    const speaking = setTimeout(() => setSpoken("offline"), spokenAfter);
    return () => clearTimeout(speaking);
  });

  return (
    <Show when={wasShown()}>
      <Show when={shown() !== "live"}>
        <p class={props.class} data-connection={shown()}>
          <Show when={shown() === "offline"}>
            <Icon icon={wifiOffIcon} size="sm" decorative />
          </Show>
          {t(`connection.${shown()}`)}
        </p>
      </Show>
      <LiveRegion topic="connection">
        <Show when={spoken()} keyed>
          {(connection) => <span>{t(`connection.${connection}`)}</span>}
        </Show>
      </LiveRegion>
    </Show>
  );
}
