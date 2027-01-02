---
"@culmen/core": minor
"@culmen/css": minor
"@culmen/react": minor
"@culmen/solid": minor
---

**Breaking:** The prop that gives a color its meaning is called `tone` in every component, and its values are the same words. Alert and Badge take `tone` instead of `variant`, and their elements have `data-tone`. Stat and Sparkline take `success` and `danger` instead of `positive` and `negative`. The plain tone of Text is `neutral`, not `default`. The skin tone of EmojiPicker is `skinTone`, with `defaultSkinTone` and `onSkinToneChange`. `toast.error()` keeps its name. Saved views made before this change are brought up to date when they open.
