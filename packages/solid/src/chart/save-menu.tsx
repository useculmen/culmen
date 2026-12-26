import { createSignal } from "solid-js";
import { chartPictureMessages } from "@culmen/core";
import type { PictureOptions } from "@culmen/core/picture";
import { downloadIcon } from "@culmen/icons";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { createSpeaker } from "../speaker.ts";

export interface SaveMenuProps {
  name: string;
}

export function SaveMenu(props: SaveMenuProps) {
  const { t } = useMessages(chartPictureMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const [problem, setProblem] = createSignal("");

  const save = async (format: PictureOptions["format"], button: HTMLButtonElement) => {
    setProblem("");
    try {
      const { chartPicture, saveFile } = await import("@culmen/core/picture");
      const picture = await chartPicture(button.closest(".culmen-chart")!, { format });
      saveFile(picture, `${props.name}.${format}`);
    } catch {
      setProblem(t("chartPicture.failed"));
    }
  };

  return (
    <div class="culmen-chart__saving">
      <span class="culmen-chart__problem" aria-live="polite" ref={speaker}>
        {problem()}
      </span>
      <ActionMenu
        class="culmen-chart__quiet"
        icon={downloadIcon}
        aria-label={t("chartPicture.save")}
        tooltip={t("chartPicture.save")}
        items={(["png", "svg"] as const).map((format) => ({
          id: format,
          label: t(`chartPicture.${format}`),
          onSelect: (_, button) => void save(format, button),
        }))}
      />
    </div>
  );
}
