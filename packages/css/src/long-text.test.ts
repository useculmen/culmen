import "@culmen/tokens/theme.css";
import type { ComponentSpec } from "@culmen/core";
import { renderMarkup } from "@culmen/conformance/markup";
import { afterEach, expect, test } from "vitest";

import.meta.glob("./*.css", { eager: true });

const specs = import.meta.glob<ComponentSpec>("../../core/src/specs/*.ts", {
  eager: true,
  import: "default",
});

const longText = `${"a".repeat(32)}@${"b".repeat(27)}.com`;

const freeText = {
  "access-list": ".culmen-access-list__name, .culmen-access-list__description",
  "load-state": ".culmen-alert__title, .culmen-empty__title",
  "undo-deadline": ".culmen-undo-deadline__description",
  accordion: ".culmen-accordion__trigger",
  "agent-status": ".culmen-agent-status__label",
  alert: ".culmen-alert__title, .culmen-alert__description",
  annotations: ".culmen-annotations__author, .culmen-annotations__quote, .culmen-annotations__body",
  "approval-request": ".culmen-approval-request__title",
  board:
    ".culmen-board__column:first-of-type .culmen-board__heading, .culmen-board__column:first-of-type .culmen-board__handle",
  "artifact-panel":
    ".culmen-artifact-panel__title, .culmen-artifact-panel__kind, .culmen-artifact-panel__content",
  "request-inbox": ".culmen-request-inbox__title",
  captions: ".culmen-captions__name, .culmen-captions__text span",
  card: ".culmen-card__title, .culmen-card__description",
  "change-review":
    ".culmen-change-review__title, .culmen-change-review__label, .culmen-change-review__before, .culmen-change-review__after, .culmen-change-review__note",
  checklist:
    ".culmen-checklist__title, .culmen-checklist__description, .culmen-checklist__label, .culmen-checklist__task-description",
  checkbox: ".culmen-checkbox__label",
  "checkbox-group": ".culmen-checkbox-group__label, .culmen-checkbox__label",
  checkpoint: ".culmen-checkpoint__label",
  "code-block": ".culmen-code-block__file",
  "comment-layer": ".culmen-comment-layer__label",
  comments: ".culmen-comments__author, .culmen-comments__about, .culmen-comments__body p",
  "dashboard-grid": ".culmen-dashboard-grid__tile:first-of-type .culmen-dashboard-grid__title",
  "description-list": ".culmen-description-list__term, .culmen-description-list__details",
  "diff-view": ".culmen-diff-view__file",
  "date-time-field":
    ".culmen-field__label:has(+ .culmen-date-time-field), .culmen-field__description, .culmen-field__error",
  "document-editor": ".culmen-document-editor__field p",
  empty: ".culmen-empty__title, .culmen-empty__description",
  "error-summary": ".culmen-error-summary__link, .culmen-error-summary__item",
  "field-list":
    ".culmen-field-list__label, .culmen-field-list__description, .culmen-field-list__name, .culmen-field-list__add .culmen-button__label, .culmen-field-list__error",
  "file-upload": ".culmen-file-upload__drop-label, .culmen-file-upload__name",
  "file-viewer": ".culmen-file-viewer__message",
  "pdf-viewer": ".culmen-pdf-viewer__message",
  form: ".culmen-field__label, .culmen-field__description, .culmen-checkbox__label, .culmen-form__status",
  "flow-canvas": ".culmen-flow-canvas__node:first-of-type .culmen-flow-canvas__handle",
  handoff: ".culmen-handoff__title, .culmen-handoff__from, .culmen-handoff__description",
  gantt: ".culmen-gantt__name",
  "flow-walkthrough": ".culmen-flow-walkthrough__name, .culmen-flow-walkthrough__title",
  funnel: ".culmen-funnel__label",
  heading: ".culmen-heading",
  highlight: ".culmen-highlight__mark",
  "inline-edit": ".culmen-inline-edit__text",
  heatmap: ".culmen-heatmap__title, .culmen-heatmap__row .culmen-heatmap__label",
  item: ".culmen-item__title, .culmen-item__description",
  "audio-clip": ".culmen-audio-clip__transcript",
  "link-preview":
    ".culmen-link-preview__site, .culmen-link-preview__title, .culmen-link-preview__description",
  "link-list": ".culmen-link-list__link",
  "json-view": ".culmen-json-view__key, .culmen-json-view__value",
  "log-viewer": ".culmen-log-viewer__source, .culmen-log-viewer__text",
  listbox: ".culmen-field__label, .culmen-listbox__item",
  "live-view": ".culmen-live-view__title, .culmen-live-view__address, .culmen-live-view__status",
  "change-history":
    ".culmen-change-history__by, .culmen-change-history__label, .culmen-change-history__before, .culmen-change-history__after",
  "job-tray": ".culmen-job-tray__title, .culmen-job-tray__name, .culmen-job-tray__problem",
  "memory-panel": ".culmen-memory-panel__title, .culmen-memory-panel__text",
  markdown: ".culmen-markdown",
  meter: ".culmen-meter__label",
  "notification-center":
    ".culmen-notification-center__title, .culmen-notification-center__description, .culmen-notification-center__name",
  "notification-settings":
    ".culmen-notification-settings__label, .culmen-notification-settings__description, .culmen-notification-settings__heading, .culmen-notification-settings__reason, .culmen-notification-settings__way .culmen-checkbox__label",
  "page-header": ".culmen-page-header__title, .culmen-page-header__description",
  "permission-rules": ".culmen-permission-rules__rule, .culmen-permission-rules__description",
  plan: ".culmen-plan__title, .culmen-plan__label",
  "plan-review": ".culmen-plan-review__title, .culmen-plan-review__label",
  progress: ".culmen-progress__label",
  "request-form": ".culmen-request-form__title, .culmen-request-form__description",
  "message-parts": ".culmen-message-parts__name",
  question:
    ".culmen-question__question, .culmen-question__label, .culmen-question__description, .culmen-question__note-label",
  prose: ".culmen-prose",
  "radio-group": ".culmen-radio-group__label, .culmen-radio-group__text",
  "range-slider": ".culmen-range-slider__label",
  "run-timeline": ".culmen-run-timeline__title, .culmen-run-timeline__agent",
  "reorder-list": ".culmen-reorder-list__content",
  treemap: ".culmen-chart__legend-item",
  "resource-timeline": ".culmen-resource-timeline__name",
  "response-compare": ".culmen-response-compare__name, .culmen-response-compare__body",
  "org-chart": ".culmen-org-chart__name, .culmen-org-chart__title",
  "run-tree": ".culmen-run-tree__title",
  rating: ".culmen-rating__label, .culmen-rating__description",
  "scope-switcher": ".culmen-scope-switcher__name",
  "segmented-control": ".culmen-segmented-control__label, .culmen-segmented-control__text",
  "segmented-bar": ".culmen-segmented-bar__label",
  "shortcut-list": ".culmen-shortcut-list__description",
  "sign-in":
    ".culmen-sign-in__title, .culmen-sign-in__description, .culmen-sign-in__provider .culmen-button__label, .culmen-sign-in__footer",
  "signature-pad": ".culmen-signature-pad__label, .culmen-signature-pad__description",
  stat: ".culmen-stat__label, .culmen-stat__value, .culmen-stat__change",
  stepper: ".culmen-stepper__label",
  suggestions: ".culmen-button__label",
  switch: ".culmen-switch__label",
  "terminal-output": ".culmen-terminal-output__command",
  text: ".culmen-text",
  "text-field": ".culmen-field__label, .culmen-field__description, .culmen-field__error",
  timeline: ".culmen-timeline__title, .culmen-timeline__description",
  "tool-call": ".culmen-tool-call__tool",
  "table-of-contents": ".culmen-table-of-contents__link",
  "tool-call-group": ".culmen-tool-call-group__label",
  tree: ".culmen-tree__text",
  "tree-select": ".culmen-field__label, .culmen-select__value",
  "typing-indicator": ".culmen-typing-indicator__label",
  "usage-budget": ".culmen-meter__label",
  whiteboard: ".culmen-whiteboard__object:nth-of-type(2) .culmen-whiteboard__text",
};

afterEach(() => document.body.replaceChildren());

test.each(Object.entries(freeText))("%s keeps long text inside a phone screen", (name, parts) => {
  document.body.classList.add("culmen");
  const spec = specs[`../../core/src/specs/${name}.ts`]!;
  const host = document.createElement("div");
  host.style.inlineSize = "18rem";
  document.body.append(host);
  renderMarkup(spec)(
    Object.fromEntries(Object.keys(spec.markup.slots).map((slot) => [slot, "Text"])),
    host,
  );
  for (const part of parts.split(", ")) {
    const texts = [...host.querySelectorAll(part)];
    expect(texts, part).not.toEqual([]);
    for (const text of texts) text.textContent = longText;
  }
  const edge = host.getBoundingClientRect().right;
  const outside = [...host.querySelectorAll(parts)].filter((text) => {
    const range = document.createRange();
    range.selectNodeContents(text);
    const clipped = getComputedStyle(text).overflowX !== "visible";
    const { right } = (clipped ? text : range).getBoundingClientRect();
    return right > edge + 1;
  });
  expect(outside.map((element) => element.className)).toEqual([]);
});
