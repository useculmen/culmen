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

## Agents that use the page

`@culmen/core/engines/bridge` lets an agent read and operate the controls on the page: Culmen's own, and native buttons, checkboxes, sliders, selects, text, date and time fields. Create the operator in the browser once the app has rendered, and give your model the tools it returns.

```ts
import { createOperator, defineAction } from "@culmen/core/engines/bridge";

const operator = createOperator({
  allow: (step) => (step.confirm ? askPerson(step) : true),
});
const planner = operator.agent({ id: "planner", name: "Planner" });

const tools = planner.tools();
const press = tools.find(({ name }) => name === "press")!;
await press.run({ control: "Add project" });
```

- Each tool has a `name`, a `description`, an `inputSchema`, an `effect` of `read`, `change` or `consequential`, and `run(input, { signal })`. `run` never throws: it returns `{ ok: true }` with the result, or `{ ok: false, error }`.
- Four tools work on every screen: `readScreen`, `setControls`, `press` and `pressConsequential`. `planner.snapshot()`, `query()` and `act()` do the same from your own code.
- `operator.offer` adds what your app can do as a whole, so an agent needs one call and not one for each control. It returns a function that takes the actions away. `operator.onOffersChange` says when the list changed. Models and browsers limit the name of a tool, so start it with a letter or `_` and use at most 64 letters, digits, `_` and `-`. Any other name throws.

```ts
const withdraw = operator.offer({
  renameProject: defineAction(
    {
      summary: "Rename the project",
      inputs: { title: { type: "string", required: true, holds: "The new title" } },
      effect: "change",
    },
    ({ title }, { change }) =>
      change({ key: "title", label: "Project name", read: project.title, write: setTitle }, title),
  ),
});
```

- Pass every change through `change`, or through `stage` for a set of staged changes. The person can then review and undo it, and the agent is told what changed. When `write` saves to a server, return its promise. Actions that change the same thing share one `key`. An action whose effect is `consequential` waits for `allow`, and is refused without it.
- `offerGrid` from `@culmen/core/engines/grid` returns the actions of a DataGrid: read rows, sort, filter and propose values for cells. An agent cannot keep its own proposals, because the grid's Keep and Undo buttons are hidden from it.
- `connectWebMcp(operator)` from `@culmen/core/adapters/webmcp` gives the same list to the agent built into the browser, where the browser supports WebMCP, and does nothing elsewhere. It returns a function that disconnects, and `operator.destroy()` disconnects too. WebMCP is a draft, and the browser does not say which agent calls, so all of them count as one, with the id `browser`.
- Each change of a value goes through the same `on…Change` callback as a click, with `source: "agent"` and the agent's id, and can be refused. Opening or closing a dialog, popover or menu carries the source but not the id.
- `operator.changes` holds what the agents changed. `undo(ids)` puts values back and leaves alone what the person changed since. Passwords and one-time codes are never recorded, so they cannot be undone.
- Submitting or resetting a form and pressing a danger button wait for `allow`. Without it they are refused. An approval no longer counts when the wording of the control changes, or when another agent changes the same form, while the person decides. While `allow` runs, read the page with `planner.snapshot()`: `query` and `act` wait until the step is decided. Mark any other control that needs the person with `data-agent-confirm="What it does"`.
- `AgentPresence` draws a frame around the control each agent is using. Subscribe to `operator.presence` and pass it `operator.presence.current()`.
- `<ChangeReview staged={operator.changes} />` lists the changes for the person to keep or undo, and follows them by itself.
- `ApprovalRequest`, `ChangeReview` and `Question` are hidden from agents, so an agent cannot answer for the person. Put `data-agent-hidden` on any approval UI of your own.

## Talk with an agent

`createVoiceSession` from `@culmen/core/engines/voice-session` runs a live spoken conversation. It opens the microphone, plays the agent and writes what both sides say into a run log as messages, so a spoken turn looks like a typed one everywhere else.

```ts
import { createWebRtcVoice } from "@culmen/core/adapters/webrtc-voice";
import { createRunLog } from "@culmen/core/engines/runs";
import { createVoiceSession } from "@culmen/core/engines/voice-session";

const session = createVoiceSession({
  log: createRunLog(),
  runId: "invoices",
  transport: createWebRtcVoice({
    exchange: (offer, signal) =>
      fetch("/api/voice", { method: "POST", body: offer, signal }).then((answer) => answer.text()),
    read: (message) => toVoiceEvents(message),
    cut: ({ id, playedFor }) => [{ type: "cut", id, playedFor }],
  }),
});

button.addEventListener("click", () => session.start());
```

- `exchange` gives the browser's offer to your server, which passes it to the voice service with its own key and returns the answer.
- `read` turns one message of the service into a list of `VoiceEvent`. `cut` makes the messages that tell the service how much of a response the person heard, in milliseconds.
- An adapter sends `person-started` as soon as a person speaks, because that puts their message before the answer. `person-text` has the whole text so far, and `agent-text` has only what is new in `delta`. `agent-started` and `agent-stopped` say when the sound plays, and text may come after both.
- When the person speaks over the agent, the message keeps only the words that were played. When the service sends the time of each word, pass them as `words` and the cut is exact. Without them the session compares the pauses in the sound with the sentences in the text. A cut can then be a word or two early or late.
- A spoken word never answers a request. Close it from a press.
- For another connection, write a `VoiceTransport`.

### Speak and point

`operateByVoice` from `@culmen/core/engines/voice-operator` wraps a transport, so the agent of the conversation can use the actions the app offers its operator. The person can point while they speak: "move these to March".

```ts
import { createOperator } from "@culmen/core/engines/bridge";
import { createPointing, operateByVoice } from "@culmen/core/engines/voice-operator";

const operator = createOperator();
operator.offer({ moveTasks });

const pointing = createPointing({
  thingAt: (element) => {
    const row = element.closest<HTMLElement>("[data-task]");
    return row
      ? {
          element: row,
          reference: {
            surface: "plan",
            kind: "items",
            items: [row.dataset.task!],
            label: row.dataset.label!,
          },
        }
      : undefined;
  },
});

const transport = operateByVoice(voiceTransport, {
  operator,
  agent: { id: "planner", name: "Planner" },
  pointing,
});
```

- This is in beta. The agent can misread what a person points at, so propose every change with `stage`, show it in ChangeReview and let nothing keep it but the person. Do not turn that off.
- `thingAt` says which thing an element belongs to. A pointer that rests on it, a press and keyboard focus all count as pointing. A press still does what it does in the app. For things picked in another way, such as a selection, call `pointing.point(references)`.
- The agent reads what was said with a mark such as `⟨1⟩` where the person pointed, and the things at each mark, through a tool named `readPointing`.
- The things that count get `data-culmen-pointed`, which `voice-session.css` outlines, and their labels follow the caption in brackets.
- Only offered actions are given to the agent, and not the tools for single controls. While the person speaks, and after they press Stop speaking, no call is taken. A change that is still running stops. An action that waits for a person's press goes on waiting.
- An adapter for a voice service sends `tool-call` events, tells the service which `tools` there are and returns each result through `answer`. `createWebRtcVoice` has `offer` and `answer` for this.
- When the service says which sentence a call answers, pass its id as `after`. A call that answers an earlier sentence is refused, because the person may have corrected it. Without `after`, cancel the response to an earlier sentence in the adapter.
- When the service sends the second at which speech started and stopped, pass it as `at`. Without it the moment is estimated from when the message arrives.

## License

[MIT](https://github.com/useculmen/culmen/blob/main/LICENSE)
