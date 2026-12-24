"use client";

import { attributeChange, sidebarMessages } from "@culmen/core";
import { sidebarSectionsPrimitive } from "@culmen/core/engines/sidebar-primitive";
import { dragHandleIcon } from "@culmen/icons";
import { usePart, usePrimitive, type PrimitiveHandle } from "@ui-sdk/react/primitive";
import type { ReactNode } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import type { ActionMenuProps } from "../menu/types.ts";
import { SectionHandleContext } from "./section-handle.ts";
import type { SidebarSection, SidebarSectionsProps } from "./types.ts";

interface PartProps {
  sections: PrimitiveHandle<typeof sidebarSectionsPrimitive>;
  id: string;
}

function Handle({ sections, id, ...rest }: PartProps & Omit<ActionMenuProps, "icon">) {
  return usePart(
    sections,
    "handle",
    { value: id },
    {
      render: (attributes) => (
        <ActionMenu
          {...attributes}
          {...rest}
          className="culmen-sidebar__handle"
          icon={dragHandleIcon}
        />
      ),
    },
    "button",
  );
}

function Section({ sections, id, children }: PartProps & { children: ReactNode }) {
  return usePart(
    sections,
    "section",
    { value: id },
    { className: "culmen-sidebar__section", children },
  );
}

export function SidebarSections<Given extends SidebarSection>({
  sections,
  onOrderChange,
  className,
  children,
  ...rest
}: SidebarSectionsProps<Given>) {
  const { t } = useMessages(sidebarMessages);
  const byId = new Map(sections.map((section) => [section.id, section]));
  const primitive = usePrimitive(sidebarSectionsPrimitive, {
    order: sections.map(({ id }) => id),
    onOrderChange: (order, details) => onOrderChange(order, attributeChange(details)),
    sectionLabel: (id) => byId.get(id)?.label,
    message: ({ type, label, position, total }) =>
      t(`sidebar.${type}`, { section: label, position, total }),
  });
  const shown = primitive.api.reorder.order(primitive.state).flatMap((id) => byId.get(id) ?? []);
  const step = (id: string, by: -1 | 1) => (event: Event, handle: HTMLElement) => {
    handle.focus();
    primitive.api.step(id, by, event);
  };
  return (
    <div {...rest} className={classes("culmen-sidebar__sections", className)}>
      {shown.map((section, index) => (
        <Section key={section.id} sections={primitive} id={section.id}>
          <SectionHandleContext
            value={
              <Handle
                sections={primitive}
                id={section.id}
                aria-label={t("sidebar.moveSection", { section: section.label })}
                items={[
                  {
                    id: "up",
                    label: t("sidebar.moveUp"),
                    disabled: index === 0,
                    onSelect: step(section.id, -1),
                  },
                  {
                    id: "down",
                    label: t("sidebar.moveDown"),
                    disabled: index === shown.length - 1,
                    onSelect: step(section.id, 1),
                  },
                ]}
              />
            }
          >
            {children(section)}
          </SectionHandleContext>
        </Section>
      ))}
    </div>
  );
}
