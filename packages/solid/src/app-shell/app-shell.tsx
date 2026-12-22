import { appShellMessages } from "@culmen/core";
import { createContext, merge, omit, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import { useMessages } from "../locale/locale.tsx";

const MainId = createContext<{ id: () => string }>({ id: () => "main" });

export interface AppShellRootProps extends JSX.HTMLAttributes<HTMLDivElement> {
  mainId?: string;
  skipLabel?: string;
  children?: JSX.Element;
}

function Root(props: AppShellRootProps) {
  const { t } = useMessages(appShellMessages);
  const merged = merge({ mainId: "main" }, props);
  const rest = omit(merged, "mainId", "skipLabel", "class", "children");
  return (
    <MainId value={{ id: () => merged.mainId }}>
      <div {...rest} class={["culmen-app-shell", merged.class]}>
        <a
          class="culmen-app-shell__skip"
          href={`#${merged.mainId}`}
          onClick={(event) => {
            const main = document.getElementById(merged.mainId);
            if (main === null) return;
            event.preventDefault();
            main.focus();
          }}
        >
          {merged.skipLabel ?? t("appShell.skip")}
        </a>
        {merged.children}
      </div>
    </MainId>
  );
}

function Header(props: JSX.HTMLAttributes<HTMLElement> & { children?: JSX.Element }) {
  const rest = omit(props, "class");
  return <header {...rest} class={["culmen-app-shell__header", props.class]} />;
}

function Main(props: JSX.HTMLAttributes<HTMLElement> & { children?: JSX.Element }) {
  const main = useContext(MainId);
  const rest = omit(props, "class");
  return (
    <main id={main.id()} tabindex="-1" {...rest} class={["culmen-app-shell__main", props.class]} />
  );
}

export const AppShell = { Root, Header, Main };
