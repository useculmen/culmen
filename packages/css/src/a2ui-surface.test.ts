import "./button.css";
import "./card.css";
import "./checkbox.css";
import "./field.css";
import "./text-field.css";
import "./a2ui-surface.css";
import { describeA2uiSurface } from "@culmen/conformance/a2ui-surface";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/a2ui-surface";

describeA2uiSurface(
  (props, container) =>
    renderMarkup(spec)(
      {
        ...(props.class === undefined ? {} : { class: props.class }),
        ...(props.streaming === undefined ? {} : { streaming: props.streaming }),
      },
      container,
    ),
  { scripted: false },
);
