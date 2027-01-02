import { defineSpec } from "../spec.ts";

const toggleIcon = (state: string) =>
  `<svg class="culmen-icon culmen-password-field__icon" data-icon="${state}" data-size="md" aria-hidden="true"><use href="#${state}"></use></svg>`;

const email =
  '<div class="culmen-field culmen-sign-in__email" data-required=""><label class="culmen-field__label" id="email-label" for="email">Email</label><input class="culmen-text-field" data-size="md" type="email" name="email" autocomplete="username" autocapitalize="none" spellcheck="false" value="" id="email" aria-labelledby="email-label" required=""></div>';

const password = `<div class="culmen-field culmen-sign-in__password" data-required=""><label class="culmen-field__label" id="password-label" for="password">Password</label><div class="culmen-password-field" data-size="md" data-required=""><input class="culmen-password-field__input" data-required="" type="password" name="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" id="password" aria-labelledby="password-label" required=""><button class="culmen-password-field__toggle" data-required="" type="button" aria-label="Show password" aria-pressed="false" aria-controls="password">${toggleIcon("visible")}${toggleIcon("hidden")}</button></div></div>`;

const options =
  '<div class="culmen-sign-in__options"><label class="culmen-checkbox culmen-sign-in__remember"><input class="culmen-checkbox__input" type="checkbox" name="remember" aria-invalid="false"><span class="culmen-checkbox__label">Keep me signed in</span></label><a class="culmen-link culmen-sign-in__forgot" data-tone="accent" data-underline="always" href="/forgot">Forgot your password?</a></div>';

export default defineSpec({
  name: "SignIn",
  category: "forms",
  status: "beta",
  since: "0.7",
  summary:
    "The whole sign-in screen: email and password, a passkey, a one-time code and other accounts, with its steps, failures and waiting times.",
  behavior: [
    "The methods follow the handlers that the app gives. With `onEmail` the email comes first and the server chooses the next step. Without it, the email and the password share one form.",
    'A handler answers `{ status: "done" }`, `{ status: "next", step }` or `{ status: "failed" }`. A handler that throws shows a general message, keeps what was typed and passes the error to `reportError`. The app goes to its next page in `onDone`, because the component never does.',
    "Answer the same, and as fast, for an email that has an account and for one that has none, in `onEmail`, `onSendCode` and `onPassword`. The built-in messages never say which one it was. A `methods` list that differs for each account tells them apart. So does `passkey.options` when it gets an email and lists the passkeys of that account, so leave `allowCredentials` empty.",
    "The server decides everything. `retryAfter` and `resendAfter`, in seconds, only show a wait, so limit the tries on the server as well.",
    "Passwords and codes go to the handler and nowhere else. They are not in the state, in a callback about the state or in the browser's storage, and an agent can neither read nor use the component.",
    "`passkey.options` returns the request that the server made, as JSON, with a new challenge each time. `passkey.verify` gets the signed answer as JSON, and the server checks its challenge, origin and signature. The browser's autofill also offers passkeys, so `passkey.options` runs once when the screen opens.",
    "When the server does not know the passkey, because the account removed it, `passkey.verify` can call `PublicKeyCredential.signalUnknownCredential?.({ rpId, credentialId: answer.id })`. The password manager then stops offering it, in browsers that have this method.",
    "`sentTo` says where a code went, and only then can the person ask for a new one. Leave it out when the code comes from an authenticator app.",
    "The passkey button shows only in a browser that has passkeys. A passkey that the person cancels leaves a quiet line and no error.",
    "Before the script has loaded, the form posts to `action` with the names `email`, `password`, `code` and `remember`. Without `action` its buttons are off until then, so a password never ends up in the address. `defaultStep`, `defaultEmail` and `defaultAnswer` show the server's answer on the next page.",
  ],
  parts: {
    root: { element: "section" },
    header: { element: "div" },
    title: { element: "h2" },
    description: { element: "p" },
    alert: { element: "div" },
    form: { element: "form" },
    email: { element: "div" },
    identity: { element: "div" },
    address: { element: "input" },
    change: { element: "button" },
    password: { element: "div" },
    options: { element: "div" },
    remember: { element: "label" },
    forgot: { element: "a" },
    code: { element: "div" },
    submit: { element: "button" },
    again: { element: "div" },
    resend: { element: "button" },
    wait: { element: "span" },
    methods: { element: "div" },
    passkey: { element: "button" },
    useCode: { element: "button" },
    note: { element: "p" },
    separator: { element: "p" },
    providers: { element: "div" },
    provider: { element: "button" },
    footer: { element: "div" },
  },
  props: {},
  needsApp: true,
  data: {
    title: { type: "content", holds: "The heading, in place of the usual one" },
    description: { type: "content", holds: "A line under the heading" },
    providers: {
      type: "list",
      of: {
        id: { type: "string", required: true, holds: "What onProvider gets" },
        label: { type: "string", required: true, holds: "The name of the other account" },
        href: { type: "url", holds: "Where its sign-in starts, in place of onProvider" },
      },
      holds: "Other accounts that a person can sign in with",
    },
    remember: { type: "boolean", holds: "Whether a checkbox offers to stay signed in" },
    forgotHref: { type: "url", holds: "The page that resets a password" },
    footer: { type: "content", holds: "The last line, such as a link to sign up" },
    action: { type: "url", holds: "Where the form posts to before the script has loaded" },
    disabled: {
      type: "boolean",
      holds: "Whether the fields and the buttons are off. Links stay on",
    },
  },
  state: {
    step: { type: "string", holds: "start, password or code" },
    email: { type: "string", holds: "The email in the first step" },
  },
  other: {
    headingLevel: "The heading level of the title; default 2",
    defaultAnswer:
      "An answer that the server already gave, shown from the start, such as why a posted form failed",
    onEmail:
      "Gets the email and answers with the next step. With it the email comes first, on its own",
    onPassword: "Gets the email and the password and checks them; adds the password field",
    onSendCode: "Sends a one-time code to the email; adds the button that asks for one",
    onCode: "Gets the email and the code that was typed, and checks them",
    passkey:
      "Adds passkeys: options returns the server's request, and verify gets the signed answer to check",
    onProvider: "Runs when a provider without href is pressed, with its id",
    onDone: "Runs after an answer of done, to open the app's next page",
  },
  spoken: {
    failure: {
      says: { holds: "Why signing in failed, and how long to wait" },
      priority: "now",
      level: "quiet",
    },
    codeSent: { says: "signIn.sent", priority: "next", level: "quiet" },
    passkeyCanceled: { says: "signIn.passkeyCanceled", priority: "next", level: "quiet" },
    done: { says: "signIn.done", priority: "next", level: "quiet" },
  },
  markup: {
    html: `<section class="culmen-sign-in" aria-labelledby="title"><div class="culmen-sign-in__header"><h2 class="culmen-heading culmen-sign-in__title" data-size="md" id="title" tabindex="-1">Sign in</h2><p class="culmen-sign-in__description">Use your work email.</p></div><form class="culmen-sign-in__form" method="post" action="/sign-in">${email}${password}${options}<button class="culmen-button culmen-sign-in__submit" type="submit" data-variant="solid" data-size="md"><span class="culmen-button__label">Sign in</span></button></form><p class="culmen-sign-in__separator">or</p><div class="culmen-sign-in__providers"><a class="culmen-button culmen-button-link culmen-sign-in__provider" data-variant="outline" data-size="md" href="/sign-in/work"><span class="culmen-button__label">Continue with your work account</span></a></div><div class="culmen-sign-in__footer">Ask your admin for an account.</div></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-sign-in-gap"],
  keyboard: {
    Enter: "in a field, send the step",
    Tab: "from the fields to the submit button, the other methods and the other accounts",
  },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
      "1.3.5",
      "1.4.3",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "3.3.8",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["login", "log in", "login form", "authentication", "passkey", "sso"],
  useWhen: ["A person signs in to an app with a password, a passkey, a code or another account"],
  doNotUseWhen: [
    "Signing up or choosing a new password: build the form from TextField and PasswordField",
    "Asking for a code alone inside another screen: use OtpField",
  ],
});
