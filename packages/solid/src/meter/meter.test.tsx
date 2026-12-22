import "@culmen/css/meter.css";
import { describeMeter, meterFixture } from "@culmen/conformance/meter";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe } from "vitest";
import { Meter } from "./meter.tsx";

describe("parts", () => {
  describeMeter((props, container) => {
    const dispose = render(
      () => (
        <Meter.Root {...props}>
          <Meter.Label>{meterFixture.label}</Meter.Label>
          <Meter.Value />
          <Meter.Track>
            <Meter.Indicator />
          </Meter.Track>
        </Meter.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeMeter((props, container) => {
    const dispose = render(() => <Meter {...props} label={meterFixture.label} />, container);
    flush();
    return dispose;
  });
});
