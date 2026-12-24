"use client";

import { sameValue, type FlowLink } from "@culmen/core/engines/canvas";
import { memo, type MouseEvent } from "react";
import { Part } from "../part.tsx";
import type { CanvasHandle } from "./flow-node.tsx";

export interface LinkActions {
  openLink: (id: string, event: MouseEvent) => void;
}

interface SharedProps {
  canvas: CanvasHandle;
  actions: LinkActions;
}

function LinkParts({ canvas, actions, link }: SharedProps & { link: FlowLink }) {
  const { id, label } = link;
  const part = { value: id, link };
  return (
    <g
      className="culmen-flow-canvas__link"
      data-link={id}
      onClick={(event) => actions.openLink(id, event)}
    >
      <Part
        of={canvas}
        slot="link"
        keyed={{ ...part, id: `${id}-reach` }}
        as="path"
        className="culmen-flow-canvas__reach"
      />
      <Part of={canvas} slot="link" keyed={part} as="path" className="culmen-flow-canvas__line" />
      {label && (
        <Part
          of={canvas}
          slot="link-label"
          keyed={part}
          as="text"
          className="culmen-flow-canvas__link-label"
        >
          {label}
        </Part>
      )}
    </g>
  );
}

const Link = memo(LinkParts, sameValue);

function LinkList({ links, ...shared }: SharedProps & { links: readonly FlowLink[] }) {
  return (
    <svg className="culmen-flow-canvas__links" aria-hidden="true">
      {links.map((link) => (
        <Link key={link.id} {...shared} link={link} />
      ))}
    </svg>
  );
}

const Kept = memo(LinkList);

export function FlowLinks(props: Parameters<typeof LinkList>[0]) {
  return <Kept {...props} />;
}
