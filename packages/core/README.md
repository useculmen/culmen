# @culmen/core

The framework-free TypeScript core of [Culmen](https://github.com/useculmen/culmen): typed component specs and the logic every framework binding shares.

```sh
npm install @culmen/core
```

```ts
import button from "@culmen/core/specs/button";

button.props.variant.type;
```

A spec lists a component's parts, props, data attributes, custom properties, keyboard contract and accessibility requirements.

## Keep a run across devices

A run log holds what an agent did and what people decided. `connectRunLog` keeps it in step with a store on your server, so a person can close the page, open it on another device and go on.

```ts
import { createHttpRunStore } from "@culmen/core/adapters/http-run-store";
import { connectRunLog } from "@culmen/core/engines/runs";

const log = connectRunLog(
  createHttpRunStore({ url: "/api/runs/7", snapshotUrl: "/api/runs/7/snapshot" }),
  {
    onConnection: (connection) => showConnection(connection),
    onError: (error, lost) => report(error, lost),
  },
);

log.subscribe(() => render(log.state()));
```

- The first screen comes from the snapshot and the events after it. `loadHistory()` fetches the earlier events, for a timeline or a replay.
- What a person decides shows at once and goes to the store when there is a connection. `unsent()` lists what the store does not have yet, and `onError` gets the events that will never be stored.
- `close()` stops reading at once and sends what is left. Its promise settles when that is done.
- A lost connection never stops a run. The log reads on from its last position. To stop a run, send a command.
- The store keeps the first answer to a request, so two devices that answer the same request end with one answer.
- When several tabs could write what an agent does, `whileOnlyWriter(name, write, signal)` runs `write` in one of them, and in the next one when that tab closes. The AG-UI adapter needs the whole history to go on with a run, so call `loadHistory()` before you start it.

The Agent Client Protocol adapter keeps a run over a lost connection too. Give `createAcpClient` the `connection` signal that aborts when the connection ends, and make a new client for the next one. `client.resume(sessionId, resume)` goes on without a replay, and `client.load(sessionId, load)` adds only what the log missed. An answer a person gave in between goes to the agent when it asks exactly the same again in the same turn. Once that turn has ended or a new prompt was sent, the person is asked again. When anything about the request has changed, the person is asked again. What the agent sent while the connection broke may be missing after `resume`, and `load` brings it back.

Your server answers three requests:

| Request                      | Answer                                                                                                                                                                             |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET url?from=41`            | An event stream. Each `data` is `{ "events": [], "end": 60 }`: the events after position 41 in order, and the last position in the store. The first comes at once, even when empty |
| `POST url` with `{ events }` | `{ "positions": [42, 43] }`, one for each event. An event the store already has keeps its first position                                                                           |
| `GET snapshotUrl`            | `{ seq, time, runs }` from `snapshotOf(state)`, or 204 when there is none                                                                                                          |

Positions start at 1 and skip none. Two events are the same when `runEventKey` gives the same text. Send a comment line, such as `: still here`, at least every 30 seconds, because the client reconnects after 45 seconds of silence. Answer 410 when the events after a position are gone, and any other 4xx status, except 401, 408, 425 and 429, to refuse an event. Set `by` on your server from the person who is signed in, and never trust the one in the request.

For another transport, write a `RunStore`. `createMemoryRunStore` from `@culmen/core/adapters/memory-run-store` is one for tests and demos.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)
