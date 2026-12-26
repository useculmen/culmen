import "@culmen/css/form.css";
import "@culmen/css/heading.css";
import "@culmen/css/stack.css";
import { defineFields } from "@culmen/core/engines/form";
import { Form } from "@culmen/react/form";
import { Heading } from "@culmen/react/heading";
import { Stack } from "@culmen/react/stack";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { focusHeading } from "../help/focus.ts";
import { sendToSupport } from "../help/support.functions.ts";
import { receive } from "../help/support.server.ts";
import { topics } from "../help/support.ts";
import { textOf } from "../help/text.ts";
import { PageButton } from "../links.tsx";
import { Notice } from "../notices.tsx";

const fields = defineFields([
  {
    name: "email",
    label: "Email",
    type: "email",
    detail: "We only use it to answer.",
    autocomplete: "email",
    required: true,
  },
  {
    name: "topic",
    label: "Topic",
    type: "choice",
    control: "select",
    placeholder: "Choose a topic",
    options: topics,
    problems: { missing: "Choose a topic" },
    required: true,
  },
  { name: "text", label: "What happened?", type: "text", multiline: true, min: 10, required: true },
]);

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

const notSent =
  "Your message was not sent. Go back to it, and check the email address, the topic and the text.";

function Contact() {
  const { sent, failed } = Route.useSearch();
  const navigate = useNavigate();
  if (sent) return <Sent number={sent} />;
  return (
    <Stack gap="6">
      <Heading level={1} size="xl">
        Contact us
      </Heading>
      <Form
        className="fields"
        fields={fields}
        method="post"
        action="/contact"
        submitLabel="Send"
        errors={failed ? [{ message: notSent }] : undefined}
        onSave={async (values) => {
          const answer = await sendToSupport({ data: values });
          if (answer.errors) return { errors: answer.errors };
          await navigate({ to: "/contact", search: { sent: answer.number } });
        }}
      />
    </Stack>
  );
}
