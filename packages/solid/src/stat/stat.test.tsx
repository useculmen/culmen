import "@culmen/css/stat.css";
import { describeStat, statFixture } from "@culmen/conformance/stat";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Stat } from "./stat.tsx";

describeStat((props, container) => {
  const dispose = render(
    () => (
      <Stat.Root {...props}>
        <Stat.Label>{statFixture.label}</Stat.Label>
        <Stat.Value>{statFixture.value}</Stat.Value>
        <Stat.Change>{statFixture.change}</Stat.Change>
      </Stat.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
