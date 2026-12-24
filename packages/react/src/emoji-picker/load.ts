import type { EmojiGroup } from "@culmen/core";

const loadEnglish = () => import("@culmen/core/emoji").then(({ englishEmoji }) => englishEmoji);

export const loadEmojiPanel = async (load: () => Promise<readonly EmojiGroup[]> = loadEnglish) => {
  const [{ EmojiPanel }, groups] = await Promise.all([import("./emoji-panel.tsx"), load()]);
  return { EmojiPanel, groups };
};
