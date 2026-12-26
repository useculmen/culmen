import "@culmen/css/sign-in.css";
import { describeSignIn } from "@culmen/conformance/sign-in";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { SignIn } from "./sign-in.tsx";

describeSignIn((props, container) => {
  const dispose = render(() => <SignIn {...props} />, container);
  flush();
  return dispose;
});
