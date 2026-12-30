# @culmen/icons

The icons of [Culmen](https://github.com/useculmen/culmen): 320 of its own drawings, one name for each meaning. Every icon comes as a line and a filled drawing, as a single import and in an SVG sprite.

```sh
npm install @culmen/icons
```

## Import one icon

```tsx
import { approvalIcon } from "@culmen/icons";
import { Button } from "@culmen/solid/button";

<Button startIcon={approvalIcon}>Allow</Button>;
```

Each import is named after its icon and ends in `Icon`, so `git-branch` is `gitBranchIcon`. An app ships only the icons it imports. `@culmen/icons/filled` exports the filled drawings under the same names.

## Use a name

```ts
import { iconNames, type IconName } from "@culmen/icons";
import sprite from "@culmen/icons/sprite.svg?url";
```

`loadIcon(name)` gives the line drawing of an icon. The first call loads those of every icon, as one file of about 26 kB with gzip. Culmen's `Icon` does this for you when it gets a name.

To use the sprite instead, serve it from your own origin and preload it. Each symbol's id is its name, so `<use href="/sprite.svg#close">` draws the close icon. `filled.svg` holds the filled drawings under the same ids. The `culmen-icon` class in `@culmen/css/icon.css` sets the size and the stroke, and the icon takes its color from the text.

## Color and motion

Each icon has one part that carries its meaning, the peak, on a quieter base. Custom properties reach both, in the sprite too:

| Property              | Sets                                                                                    |
| --------------------- | --------------------------------------------------------------------------------------- |
| `--culmen-icon-peak`  | The color of the peak                                                                   |
| `--culmen-icon-body`  | The fill of the shape behind the lines                                                  |
| `--culmen-icon-play`  | How far the icon's motion has gone, from 0 at rest to 1, and just below 0 as it settles |
| `--culmen-icon-swing` | The same for an icon that hangs or rings, from -1 to 1                                  |

In `@culmen/css`, `data-two-tone` on the icon colors both parts from the theme, and `data-animated` plays the motion once on hover and on keyboard focus, and on a press where the screen has no hover. An icon moves the way its object does: a bell swings, a rocket lifts off. Nothing moves for people who ask for reduced motion.

## Scenes for empty screens

A scene is a flat drawing of one situation, and the default picture for an empty screen. `@culmen/icons/scenes` exports twelve, each named after its situation:

| Scene                  | Situation                                 |
| ---------------------- | ----------------------------------------- |
| `nothingYetScene`      | A list, table or page with no items yet   |
| `noResultsScene`       | A search or filter that matched nothing   |
| `allDoneScene`         | Everything waiting has been handled       |
| `offlineScene`         | The connection is lost                    |
| `errorScene`           | Something broke and the person can retry  |
| `noAccessScene`        | The person may not see this               |
| `notFoundScene`        | The page or item does not exist           |
| `welcomeScene`         | The first visit to an app or an area      |
| `dropFilesScene`       | A place to drop or upload files           |
| `agentWorkingScene`    | An agent is working and nothing shows yet |
| `nothingSelectedScene` | A detail pane with no item chosen         |
| `setupDoneScene`       | A setup flow is complete                  |

Import one and put it in the media of `Empty`:

```tsx
import { noResultsScene } from "@culmen/icons/scenes";
import { Empty } from "@culmen/solid/empty";
import { Scene } from "@culmen/solid/scene";

<Empty media={<Scene scene={noResultsScene} />} title="Nothing matches" />;
```

An app ships only the scenes it imports. They hold no colors: `@culmen/css/scene.css` draws them in the colors of your theme, in light and dark mode. Keep the 3D pictures for onboarding and marketing.

## 3D pictures

Every icon also comes as a 3D picture, 256 px wide on a clear background. Use it from 48 px up. `inbox.webp` faces the reader and lines up with the text and icons around it, so it fits most screens. `inbox-tilted.webp` shows its side, for bigger moments such as onboarding and marketing.

```tsx
import inbox from "@culmen/icons/3d/inbox.webp";

<img src={inbox} alt="" width="128" height="128" />;
```

The pictures are pale at the edges, so put the same message in text beside them.

## Live 3D

`@culmen/icons/3d/viewer` draws a 3D icon that a person can turn by dragging it or with the arrow keys. It needs [three](https://threejs.org), which an app downloads only when it imports the viewer.

```sh
npm install three
```

```ts
import { approvalIcon } from "@culmen/icons/3d";
import { createIconViewer } from "@culmen/icons/3d/viewer";

const viewer = createIconViewer(canvas, { icon: approvalIcon, label: "Approved" });
viewer.play();
viewer.update({ finish: "graphite" });
viewer.dispose();
```

The viewer fills the canvas, so set its size in CSS. Without one, it is 16rem square. `play` runs the same motion as the flat icon, and does nothing for people who ask for reduced motion. `view` is `straight` or `tilted`, the way the icon rests until a person turns it. `finish` is `porcelain`, `graphite`, `glass`, `sunrise` or `meadow`, or your own colors in the same form as `finishes`. Load the viewer with a dynamic import, and show the 3D picture of the icon until it is ready.

## Find an icon by its meaning

`@culmen/icons/meanings` says what each icon means and which other words people use for it, so search for "trash" finds `delete`. Coding agents can ask the `search_icons` tool of [@culmen/mcp](https://www.npmjs.com/package/@culmen/mcp).

```ts
import { iconMeanings } from "@culmen/icons/meanings";

iconMeanings.delete.words;
```

## File types

`fileTypeIcon` names the icon for a file's name or path: an exact name such as `package.json` first, then the longest extension such as `test.ts`, and a plain page when nothing matches. There are 78 types.

```ts
import { fileTypeIcon } from "@culmen/icons";

fileTypeIcon("src/app.test.ts");
fileTypeIcon("src/app.test.ts", "filled");
```

The first gives `file-type-typescript-test`, a mark on its own that stays clear in a list. `"line"` and `"filled"` put the mark on a page, for bigger places. Culmen's `Icon` draws the name, and both sprites hold it. The first one that shows loads the drawings of every type, about 14 kB with gzip. `@culmen/icons/3d/file-type-<type>-line.webp` and `-filled.webp` are 3D pictures of the pages, and each has a `-tilted.webp` too.

When you know the type, import its icon, and the app ships that one alone:

```tsx
import { fileTypePdfIcon, fileTypePdfFilledIcon } from "@culmen/icons/file-types";

<Icon icon={fileTypePdfIcon} decorative />;
```

Each type has a color for light and dark mode. Set `--culmen-icon-file` to draw them all in one color, such as `currentColor`, and `--culmen-icon-file-ink` for the mark on a filled page.

The drawings are Culmen's own. The list of which names and extensions belong to a type comes from [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme), whose MIT license ships as `dist/LICENSE-material-icon-theme`.

## Change a drawing

The drawings are in `drawings`, one file for each area and `file-types.ts` for file types. `pnpm build` turns them into the sprites and the files in `src` that hold the names, meanings and imports. It stops when two parts of an icon come too close to stay clear at small sizes, or when an icon leaves its frame. Then run `pnpm pictures`, which draws the 3D picture of each changed icon in Chromium. Commit the generated files and the pictures with the drawing.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)
