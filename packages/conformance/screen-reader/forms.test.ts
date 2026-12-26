import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press, focus, hear, type } = useScreenReader();

test("Form lists its problems, and each one leads to its field", async () => {
  await open("components-forms-form--playground", 'button[type="submit"]', "Send", "button");
  await press("Enter", "There is a problem", "Email: Enter an answer");
  await press("Tab", "Email: Enter an answer", "link");
  await press("Enter", "Email", "edit", "required", "invalid entry", "Enter an answer");
});

test("Form names the step that it opens", async () => {
  await open("components-forms-form--steps", 'button[type="submit"]', "Continue");
  await press("Enter", "Dates", "heading");
  await press("Tab", "Start date", "required");
});

test("Form that saves on change says when it has saved", async () => {
  await open("components-forms-form--saves-on-change", "input", "Workspace name", "edit");
  await press("x");
  expect(await hear("Tab", 3)).toContain("Saved");
});

test("Form says what someone else changed", async () => {
  await open("components-forms-form--conflict", "input", "Name", "edit");
  await press("Tab", "Use theirs", "button", "Their answer: Ada O. Okafor");
});

test("SignIn asks for the password after the email and reads a refusal", async () => {
  await open("components-forms-signin--email-first", "input", "Email", "edit", "required");
  await type("a@b.co");
  expect(await hear("Enter", 2)).toContain("Password");
  await press("x");
  expect(await hear("Enter", 2)).toContain("The email or the password is not right.");
});

test("AccessList adds an address and names whose access changes", async () => {
  await open("components-forms-accesslist--team-members", "input", "Invite by email", "edit");
  await type("k@o.org");
  await press("Enter", "Added k at o dot org");
  await press("Tab", "Role", "Viewer", "Reads and comments");
  await focus('[aria-label="Remove Grace Lin"]', "Remove Grace Lin", "button");
  expect(await hear("Enter", 2)).toContain("Removed Grace Lin");
});

test("AccessList reads why an address cannot be invited", async () => {
  await open(
    "components-forms-accesslist--invite-problems",
    "input",
    "Invite by email",
    "invalid entry",
    "lena at acme dot io has access already",
    "silas at acme is not an email address",
    "Outside your organization: kim at other dot org",
  );
});
