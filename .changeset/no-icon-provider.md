---
"@culmen/solid": minor
---

`IconProvider` is gone, because every icon draws with no setup. Remove `<IconProvider sprite={sprite}>` around your app and the import of its sprite. Give `Icon` an icon imported from `@culmen/icons`, such as `<Icon icon={approvalIcon} decorative />`, or keep giving a name. For filled icons, import them from `@culmen/icons/filled`. The sprites are still in `@culmen/icons` for markup you write yourself.
