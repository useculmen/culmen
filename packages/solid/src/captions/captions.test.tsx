import "@culmen/css/captions.css";
import { captionMessages, describeCaptions } from "@culmen/conformance/captions";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Captions } from "./captions.tsx";

describeCaptions((props, container) => {
  const dispose = render(() => <Captions messages={captionMessages} {...props} />, container);
  flush();
  return dispose;
});
