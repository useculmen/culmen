import "@culmen/css/sign-in.css";
import { SignIn } from "@culmen/react/sign-in";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { signIn } from "../help/account.functions.ts";
import { check } from "../help/account.server.ts";

export const Route = createFileRoute("/sign-in")({
  head: () => ({ meta: [{ title: "Sign in · Help center" }] }),
  validateSearch: ({ failed }): { failed?: true | undefined } => ({
    failed: failed === true || undefined,
  }),
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (request.headers.get("origin") !== new URL(request.url).origin)
          return new Response("This form was sent from another site.", { status: 403 });
        const values = await request.formData();
        const answer = check(String(values.get("email")), String(values.get("password")));
        const Location = answer.status === "done" ? "/" : "/sign-in?failed=true";
        return new Response(null, { status: 303, headers: { Location } });
      },
    },
  },
  component: SignInPage,
});

function SignInPage() {
  const { failed } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <SignIn
      className="fields"
      headingLevel={1}
      description="See the messages you sent us."
      action="/sign-in"
      onPassword={(entry) => signIn({ data: entry })}
      onDone={() => void navigate({ to: "/" })}
      defaultAnswer={failed && { status: "failed" }}
    />
  );
}
