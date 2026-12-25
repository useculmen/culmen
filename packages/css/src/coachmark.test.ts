import "./coachmark.css";
import { describeCoachmark } from "@culmen/conformance/coachmark";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/coachmark";

describeCoachmark(
  ({ children, class: className }, container) =>
    renderMarkup(spec)({ children, ...(className && { class: className }) }, container),
  {
    scripted: false,
  },
);
