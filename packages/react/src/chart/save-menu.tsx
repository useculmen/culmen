"use client";

import { chartPictureMessages } from "@culmen/core";
import type { PictureOptions } from "@culmen/core/picture";
import { downloadIcon } from "@culmen/icons";
import { useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { useSpeaker } from "../speak.ts";

export interface SaveMenuProps {
  name: string;
}

const savePicture = async (
  figure: Element,
  format: PictureOptions["format"],
  name: string,
): Promise<boolean> => {
  try {
    const { chartPicture, saveFile } = await import("@culmen/core/picture");
    saveFile(await chartPicture(figure, { format }), `${name}.${format}`);
    return true;
  } catch {
    return false;
  }
};

export function SaveMenu({ name }: SaveMenuProps) {
  const { t } = useMessages(chartPictureMessages);
  const speaker = useSpeaker<HTMLSpanElement>(() => ({ level: "quiet" }));
  const [isFailed, setIsFailed] = useState(false);

  const save = async (format: PictureOptions["format"], button: HTMLButtonElement) => {
    setIsFailed(false);
    setIsFailed(!(await savePicture(button.closest(".culmen-chart")!, format, name)));
  };

  return (
    <div className="culmen-chart__saving">
      <span className="culmen-chart__problem" aria-live="polite" ref={speaker}>
        {isFailed && t("chartPicture.failed")}
      </span>
      <ActionMenu
        className="culmen-chart__quiet"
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
