import "@culmen/css/progress.css";
import { describeProgress, progressFixture } from "@culmen/conformance/progress";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Progress } from "./progress.tsx";

describeProgress((props, container) => {
  const dispose = render(
    () => (
      <Progress.Root {...props}>
        <Progress.Label>{progressFixture.label}</Progress.Label>
        <Progress.Value />
        <Progress.Track>
          <Progress.Indicator />
        </Progress.Track>
      </Progress.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
