import "@culmen/css/link-list.css";
import { describeLinkList, linkListFixture } from "@culmen/conformance/link-list";
import { mount } from "../story-support/mount.tsx";
import { LinkList } from "./index.ts";

describeLinkList(({ class: className, ...props }, container) =>
  mount(
    <LinkList.Root {...props} className={className}>
      {linkListFixture.map((entry) => (
        <LinkList.Item key={entry.href} href={entry.href} current={"current" in entry}>
          {entry.label}
        </LinkList.Item>
      ))}
    </LinkList.Root>,
    container,
  ),
);
