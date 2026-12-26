import "./sign-in.css";
import { describeSignIn, renderSignInMarkup } from "@culmen/conformance/sign-in";

describeSignIn(renderSignInMarkup, { scripted: false });
