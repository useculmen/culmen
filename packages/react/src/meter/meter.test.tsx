import "@culmen/css/meter.css";
import { describeMeter, meterFixture } from "@culmen/conformance/meter";
import { describe } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Meter } from "./index.ts";

describe("parts", () => {
  describeMeter(({ class: className, ...props }, container) =>
    mount(
      <Meter.Root {...props} className={className}>
        <Meter.Label>{meterFixture.label}</Meter.Label>
        <Meter.Value />
        <Meter.Track>
          <Meter.Indicator />
        </Meter.Track>
      </Meter.Root>,
      container,
    ),
  );
});

describe("whole", () => {
  describeMeter(({ class: className, ...props }, container) =>
    mount(<Meter {...props} className={className} label={meterFixture.label} />, container),
  );
});
