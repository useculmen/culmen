---
"@culmen/core": patch
"@culmen/mcp": minor
---

`search_components` puts an exact name first, matches whole words of a name and skips words such as "or" and "the". It also knows more names that people use, such as "workflow builder" and "key value pairs". `get_tokens` understands everyday words such as "background", "primary", "spacing" and "motion", and says so when Culmen has no such token, as for breakpoints.
