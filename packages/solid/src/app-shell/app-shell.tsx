import { createContext, merge, omit, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";

const MainId = createContext<{ id: () => string }>({ id: () => "main" });

export interface AppShellRootProps extends JSX.HTMLAttributes<HTMLDivElement> {
  mainId?: string;
  skipLabel?: string;
  children?: JSX.Element;
}

function Root(props: AppShellRootProps) {
  const merged = merge({ mainId: "main", skipLabel: "Skip to content" }, props);
  const rest = omit(merged, "mainId", "skipLabel", "class", "children");
  return (
    <MainId value={{ id: () => merged.mainId }}>
      <div {...rest} class={["culmen-app-shell", merged.class]}>
        <a class="culmen-app-shell__skip" href={`#${merged.mainId}`}>
          {merged.skipLabel}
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
