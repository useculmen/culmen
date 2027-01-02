---
"@culmen/core": minor
---

`addColumns` of a columnar table also takes a column as `entries` and a typed array of `codes`, which is how Arrow keeps a dictionary. Ten million rows given this way load in about 0.2 seconds, where two columns of texts took about two.
