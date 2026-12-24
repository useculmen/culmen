import "@culmen/css/button.css";
import "@culmen/css/error-summary.css";
import "@culmen/css/heading.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import { Button } from "@culmen/react/button";
import { ErrorSummary } from "@culmen/react/error-summary";
import { Heading } from "@culmen/react/heading";
import { NativeSelect } from "@culmen/react/native-select";
import { Stack } from "@culmen/react/stack";
import { Text } from "@culmen/react/text";
import { TextArea } from "@culmen/react/text-area";
import { TextField } from "@culmen/react/text-field";
import { toast } from "@culmen/react/toast";
import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { focusHeading } from "../help/focus.ts";
import { sendToSupport } from "../help/support.functions.ts";
import { receive } from "../help/support.server.ts";
import { topics, type SupportError } from "../help/support.ts";
import { textOf } from "../help/text.ts";
import { PageButton } from "../links.tsx";
import { Notice } from "../notices.tsx";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact us · Help center" }] }),
  validateSearch: ({ sent, failed }): { sent?: string | undefined; failed?: true | undefined } => ({
    sent: /^H-\d{4}$/.test(textOf(sent)) ? textOf(sent) : undefined,
    failed: failed === true || undefined,
  }),
  server: {
    handlers: {
      POST: async ({ request }) => {
        const answer = receive(messageIn(await request.formData()));
        const query = answer.errors ? "failed=true" : `sent=${answer.number}`;
        return new Response(null, { status: 303, headers: { Location: `/contact?${query}` } });
      },
    },
  },
  component: Contact,
});

const messageIn = (values: FormData) => ({
  email: textOf(values.get("email")),
  topic: textOf(values.get("topic")),
  text: textOf(values.get("text")),
});

function Sent(props: { number: string }) {
  useEffect(focusHeading, []);
  return (
    <Notice
      title="We have your message"
      description={`Its number is ${props.number}. We answer by email within a day.`}
    >
      <PageButton to="/">Show the articles</PageButton>
    </Notice>
  );
}

function Contact() {
  const [errors, setErrors] = useState<readonly SupportError[]>([]);
  const [isSending, setSending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { sent, failed } = Route.useSearch();
  const navigate = useNavigate();
  const isHydrated = useHydrated();
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (attempt > 0) summary.current?.focus();
  }, [attempt]);

  const send = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    const data = messageIn(new FormData(event.currentTarget));
    setSending(true);
    try {
      const answer = await sendToSupport({ data });
      setErrors(answer.errors ?? []);
      setAttempt((count) => count + 1);
      if (!answer.errors) await navigate({ to: "/contact", search: { sent: answer.number } });
    } catch {
      toast.error("Your message was not sent. Check your connection, then send it again.");
    }
    setSending(false);
  };
  const problem = (field: SupportError["field"]) => {
    const message = errors.find((error) => error.field === field)?.message;
    return message ? { invalid: true, error: message } : {};
  };

  if (sent) return <Sent number={sent} />;
  return (
    <Stack gap="6">
      <Heading level={1} size="xl">
        Contact us
      </Heading>
      {failed && attempt === 0 && (
        <Text tone="danger">
          Your message was not sent. Go back to it, and check the email address, the topic and the
          text.
        </Text>
      )}
      <form
        method="post"
        action="/contact"
        noValidate={isHydrated}
        onSubmit={(event) => void send(event)}
      >
        <Stack className="fields" gap="4">
          {errors.length > 0 && <ErrorSummary ref={summary} errors={errors} />}
          <TextField
            label="Email"
            description="We only use it to answer."
            name="email"
            type="email"
            autoComplete="email"
            required
            {...problem("email")}
          />
          <NativeSelect
            label="Topic"
            name="topic"
            required
            placeholder="Choose a topic"
            items={topics.map((topic) => ({ value: topic, label: topic }))}
            {...problem("topic")}
          />
          <TextArea
            label="What happened?"
            name="text"
            grow
            required
            minLength={10}
            {...problem("text")}
          />
          <Button type="submit" loading={isSending}>
            Send
          </Button>
        </Stack>
      </form>
    </Stack>
  );
}
