import "@culmen/tokens/theme.css";
import "./app.css";
import { render } from "@solidjs/web";
import { App } from "./app.tsx";
import { canHear } from "./voice/can-hear.ts";

const voice = () => import("./voice/browser-voice.ts").then(({ browserVoice }) => browserVoice);

render(() => <App {...(canHear() && { voice })} />, document.getElementById("root")!);
