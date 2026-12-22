---
"@culmen/core": minor
"@culmen/solid": patch
---

An app ships only the built-in text of the components it uses, instead of the whole message catalog. Each component's messages are exported on their own, such as `codeBlockMessages`, and `translateGroup` reads one group. `messages`, `createTranslator` and `LocaleProvider` work as before.
