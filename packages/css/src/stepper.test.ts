import "./stepper.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeStepper } from "@culmen/conformance/stepper";
import spec from "@culmen/core/specs/stepper";

describeStepper(renderMarkup(spec));
