import "@culmen/css/description-list.css";
import {
  describeDescriptionList,
  descriptionListFixture,
} from "@culmen/conformance/description-list";
import { describe } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { DescriptionList } from "./index.ts";

describe("parts", () => {
  describeDescriptionList(({ class: className, ...props }, container) =>
    mount(
      <DescriptionList.Root {...props} className={className}>
        {descriptionListFixture.map((entry) => (
          <DescriptionList.Item key={entry.term} term={entry.term}>
            {entry.details}
          </DescriptionList.Item>
        ))}
      </DescriptionList.Root>,
      container,
    ),
  );
});

describe("whole", () => {
  describeDescriptionList(({ class: className, ...props }, container) =>
    mount(
      <DescriptionList {...props} className={className} items={descriptionListFixture} />,
      container,
    ),
  );
});
