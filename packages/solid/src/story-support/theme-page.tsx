import { For } from "solid-js";
import { themeModes } from "@culmen/core";
import { ThemeProvider, useTheme } from "../theme/theme.tsx";

function ThemeChoice() {
  const { mode, setMode } = useTheme();
  return (
    <For each={themeModes}>
      {(choice) => (
        <button
          type="button"
          aria-pressed={mode() === choice ? "true" : "false"}
          onClick={() => setMode(choice)}
        >
          {choice}
        </button>
      )}
    </For>
  );
}

export const ThemePage = {
  render: () => (
    <ThemeProvider>
      <ThemeChoice />
    </ThemeProvider>
  ),
};

export default { title: "Theme page" };
