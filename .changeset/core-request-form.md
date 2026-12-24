---
"@culmen/core": minor
---

An agent can ask for several values at once. A run log takes a request and an answer of the kind `form`, and refuses an answer that does not fit the fields. The AG-UI adapter makes one from an interrupt whose `responseSchema` asks for several fields, or for one that is not a plain choice or text, and sends the values back under their names. Before, such an interrupt became an approval that nobody could answer. `@culmen/core/specs/request-form` describes the component, and `formFrom` reads fields from a JSON Schema. It leaves out a field whose limits the form cannot check. Code that handles every kind of request, or every `RequestRow` kind, now needs a case for `form`.
