---
"@culmen/icons": minor
---

Culmen draws its own icons: 320 in one style, each as a line and a filled drawing. `@culmen/icons` exports every icon as an import, such as `approvalIcon`, and `@culmen/icons/filled` the filled ones, so an app ships only the icons it uses. `sprite.svg` holds the line drawings, `filled.svg` the filled ones, and `@culmen/icons/meanings` says what each icon means and the words people search for.

Names now say what an icon means. These changed:

| Before            | Now             |
| ----------------- | --------------- |
| `adjustments`     | `adjust`        |
| `award`           | `achievement`   |
| `bolt`            | `instant`       |
| `brain`           | `reasoning`     |
| `briefcase`       | `business`      |
| `brush`           | `theme`         |
| `bulb`            | `idea`          |
| `calendar-event`  | `calendar`      |
| `cart`            | `bag`           |
| `chart-bar`       | `chart`         |
| `cpu`             | `processor`     |
| `currency-dollar` | `dollar`        |
| `file-text`       | `document`      |
| `flame`           | `streak`        |
| `hash`            | `channel`       |
| `hourglass`       | `wait`          |
| `id`              | `identity`      |
| `list-check`      | `plan`          |
| `messages`        | `conversation`  |
| `notebook`        | `notes`         |
| `percentage`      | `percent`       |
| `phone`           | `call`          |
| `plug`            | `integration`   |
| `qrcode`          | `qr-code`       |
| `reload`          | `refresh`       |
| `robot`           | `agent`         |
| `rocket`          | `launch`        |
| `school`          | `education`     |
| `shield`          | `protection`    |
| `shield-check`    | `approval`      |
| `smile`           | `reaction`      |
| `sparkles`        | `generate`      |
| `support`         | `help-center`   |
| `tools`           | `tool`          |
| `truck`           | `delivery`      |
| `user`            | `person`        |
| `user-add`        | `person-add`    |
| `user-check`      | `person-check`  |
| `user-remove`     | `person-remove` |
| `users`           | `people`        |
| `wand`            | `auto-fix`      |

`fileIcon` and `FileIconName` are now `fileTypeIcon` and `FileTypeIconName`, because `fileIcon` is the icon of a file.
