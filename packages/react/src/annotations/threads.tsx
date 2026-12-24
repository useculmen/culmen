"use client";

import {
  annotationsMessages,
  createAnnotationFocus,
  isDraftWaiting,
  keepEqual,
  type Annotation,
  type AnnotationDrafts,
  type AnnotationFocus,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { agentIcon } from "@culmen/icons";
import {
  memo,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type RefObject,
} from "react";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useNotice } from "../speak.ts";
import { TextArea } from "../text-area/text-area.tsx";
import { useOpenDrafts, type ThreadHandlers } from "./drafts.ts";

type ShowHandler = (id: string, event: MouseEvent) => void;

type SettleHandlers = Pick<ThreadHandlers<never>, "onResolve" | "onReopen">;

interface ThreadProps {
  item: Annotation;
  isCurrent: boolean;
  focus: AnnotationFocus;
  handlers: SettleHandlers;
  onShow: ShowHandler | undefined;
}

function ThreadItem({ item, isCurrent, focus, handlers, onShow }: ThreadProps) {
  const { t } = useMessages(annotationsMessages);
  const element = useRef<HTMLLIElement>(null);
  const { id, author, quote, resolved, saving } = item;
  useLayoutEffect(() => focus.attach(id, element.current!), [focus, id]);
  const settle = resolved ? handlers.onReopen : handlers.onResolve;
  return (
    <li
      className="culmen-annotations__item"
      ref={element}
      tabIndex={-1}
      data-current={isCurrent ? "" : undefined}
      onFocus={() => focus.enterItem(id)}
    >
      <div className="culmen-annotations__meta">
        <span className="culmen-annotations__author">{author}</span>
        {item.agent && (
          <span className="culmen-annotations__agent">
            <Icon
              className="culmen-annotations__agent-icon"
              icon={agentIcon}
              size="sm"
              decorative
            />
            {t("annotations.agent")}
          </span>
        )}
        {item.time && <span className="culmen-annotations__time">{item.time}</span>}
        {saving && <span className="culmen-annotations__saving">{t("annotations.saving")}</span>}
      </div>
      {onShow && item.start !== undefined ? (
        <button
          className="culmen-annotations__quote"
          type="button"
          aria-current={isCurrent ? "true" : undefined}
          aria-label={quote ? t("annotations.showQuote", { quote }) : undefined}
          onClick={(event) => onShow(id, event)}
        >
          {quote ?? t("annotations.showPassage")}
        </button>
      ) : (
        quote && <p className="culmen-annotations__quote">{quote}</p>
      )}
      {item.outdated && <p className="culmen-annotations__outdated">{t("annotations.outdated")}</p>}
      <p className="culmen-annotations__body">{item.body}</p>
      {settle && (
        <Button
          className="culmen-annotations__settle"
          variant="outline"
          size="sm"
          aria-disabled={saving ? "true" : undefined}
          aria-label={t(resolved ? "annotations.reopenComment" : "annotations.resolveComment", {
            author,
          })}
          onClick={(event) => {
            if (saving) return;
            settle(id, changeFrom(resolved ? "reopen-press" : "resolve-press", event.nativeEvent));
          }}
        >
          {t(resolved ? "annotations.reopen" : "annotations.resolve")}
        </Button>
      )}
    </li>
  );
}

const Thread = memo(
  ThreadItem,
  (before, after) =>
    before.isCurrent === after.isCurrent &&
    before.focus === after.focus &&
    before.handlers === after.handlers &&
    before.onShow === after.onShow &&
    keepEqual(before.item, after.item) === before.item,
);

function Problem() {
  const { t } = useMessages(annotationsMessages);
  const notice = useNotice<HTMLParagraphElement>();
  return (
    <p className="culmen-annotations__problem" role="status" ref={notice}>
      {t("annotations.failed")}
    </p>
  );
}

interface ComposerProps<About extends object> {
  draftKey: number;
  drafts: AnnotationDrafts<About>;
  quoteOf: ((about: About) => string | undefined) | undefined;
  focus: AnnotationFocus;
  handlers: ThreadHandlers<About & { body: string }>;
  root: RefObject<HTMLElement | null>;
}

function ComposerForm<About extends object>({
  draftKey,
  drafts,
  quoteOf,
  focus,
  handlers,
  root,
}: ComposerProps<About>) {
  const { t } = useMessages(annotationsMessages);
  const form = useRef<HTMLFormElement>(null);
  const read = () => drafts.get(draftKey);
  const draft = useSyncExternalStore(drafts.subscribe, read, read);
  const isHere = draft !== undefined;
  useLayoutEffect(
    () => (isHere ? drafts.attach(draftKey, form.current!) : undefined),
    [drafts, draftKey, isHere],
  );
  if (!draft) return null;
  const quote = quoteOf?.(draft.about);
  const isWaiting = isDraftWaiting(draft);
  return (
    <form
      className="culmen-annotations__composer"
      ref={form}
      onFocus={() => focus.enterDraft(draftKey)}
      onSubmit={(event) => {
        event.preventDefault();
        drafts.send(draftKey, (comment) => {
          const details = changeFrom("add-press", event.nativeEvent);
          handlers.onAdd?.(comment, details);
          return !details.canceled;
        });
      }}
    >
      {quote && <p className="culmen-annotations__quote">{quote}</p>}
      <TextArea
        label={t("annotations.write")}
        size="sm"
        rows={2}
        submitShortcut="mod+enter"
        value={draft.body}
        onValueChange={(body) => drafts.write(draftKey, body)}
      />
      {draft.hasFailed && <Problem />}
      <div className="culmen-annotations__actions">
        <Button
          className="culmen-annotations__add"
          type="submit"
          size="sm"
          aria-disabled={isWaiting ? "true" : undefined}
        >
          {t("annotations.add")}
        </Button>
        <Button
          className="culmen-annotations__discard"
          variant="ghost"
          size="sm"
          onClick={() => {
            focus.forget();
            drafts.discard(draftKey);
            if (document.activeElement === document.body) root.current!.focus();
          }}
        >
          {t("annotations.discard")}
        </Button>
        {isWaiting && <span className="culmen-annotations__saving">{t("annotations.saving")}</span>}
      </div>
    </form>
  );
}

const Composer = memo(ComposerForm) as typeof ComposerForm;

interface ThreadsProps<About extends object> {
  items: readonly Annotation[];
  drafts: AnnotationDrafts<About>;
  handlers: ThreadHandlers<About & { body: string }>;
  isDraftHere?: (about: About) => boolean;
  quoteOf?: (about: About) => string | undefined;
  current?: string | null;
  onShow?: ShowHandler;
}

export function Threads<About extends object>({
  items,
  drafts,
  handlers,
  isDraftHere,
  quoteOf,
  current = null,
  onShow,
}: ThreadsProps<About>) {
  const { t } = useMessages(annotationsMessages);
  const root = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLDetailsElement>(null);
  const [focus] = useState(() => createAnnotationFocus(drafts));
  const keys = useOpenDrafts(drafts, isDraftHere);
  const open = items.filter(({ resolved }) => !resolved);
  const resolved = items.filter((item) => item.resolved);
  const folded = resolved.find(({ id }) => id === current)?.id;

  useLayoutEffect(() => {
    const order = items.filter((item) => !item.resolved).map(({ id }) => id);
    focus.follow(root.current!, order);
  }, [focus, items]);
  useLayoutEffect(() => {
    if (folded !== undefined) fold.current!.open = true;
  }, [folded]);

  const thread = (item: Annotation) => (
    <Thread
      key={item.id}
      item={item}
      isCurrent={current === item.id}
      focus={focus}
      handlers={handlers}
      onShow={onShow}
    />
  );

  return (
    <div
      className="culmen-annotations__threads"
      ref={root}
      tabIndex={-1}
      onBlur={(event) => focus.leave(event.currentTarget, event.target)}
    >
      {keys.map((key) => (
        <Composer
          key={key}
          draftKey={key}
          drafts={drafts}
          quoteOf={quoteOf}
          focus={focus}
          handlers={handlers}
          root={root}
        />
      ))}
      {open.length > 0 && <ol className="culmen-annotations__list">{open.map(thread)}</ol>}
      {resolved.length > 0 && (
        <details className="culmen-annotations__resolved" ref={fold}>
          <summary className="culmen-annotations__count">
            {t("annotations.resolved", { count: resolved.length })}
          </summary>
          <ol className="culmen-annotations__list">{resolved.map(thread)}</ol>
        </details>
      )}
    </div>
  );
}
