import { expect, test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { focus, open, press, hear, type } = useScreenReader();

test("NotificationCenter counts what is unread and names every button", async () => {
  await open(
    "components-feedback-notificationcenter--closed",
    "button",
    "Notifications: 140 unread",
    "button",
    "collapsed",
  );
  await press("Enter", "Notifications", "dialog", "Mark all as read");
  await press("Tab", "Order 1048 was packed", "Unread", "link");
  await press("Escape", "Notifications: 140 unread", "button");
});

test("NotificationCenter says that new ones arrived and moves to them", async () => {
  await open(
    "components-feedback-notificationcenter--list-in-page",
    'button:has-text("Let two more arrive")',
    "Let two more arrive",
  );
  expect(await hear("Enter", 5)).toContain("2 new notifications");
  await focus(".culmen-notification-center__new", "Show 2 new", "button");
  await press("Enter", "The payment of Harbor Foods failed", "Unread", "link");
  await press("Tab", "Mark as read: The payment of Harbor Foods failed", "button");
  await press("Enter", "Mark as unread: The payment of Harbor Foods failed");
  await focus('[aria-label^="Join"]', "Join: Grace Lin invited you to Design reviews", "button");
  await focus(".culmen-notification-center__read-all", "Mark all as read", "button");
  await press("Enter", "Marked as read");
});

test("NotificationCenter says why a change was refused", async () => {
  await open(
    "components-feedback-notificationcenter--changes-refused",
    ".culmen-notification-center__read",
    "Mark as read: Omar Haddad mentioned you in Launch plan",
  );
  expect(await hear("Enter", 3)).toContain("You are offline. Nothing was changed.");
});

test("NotificationSettings names the topic of each checkbox", async () => {
  await open(
    "components-forms-notificationsettings--fixed-and-unavailable",
    "input",
    "Mentions",
    "In app",
    "check box",
    "checked",
  );
  await press("Space", "not checked");
  await press("Tab", "Email", "checked");
  await press("Tab", "Push", "checked");
  await press("Tab", "Review requests", "In app");
  await focus(
    'input[aria-disabled="true"]',
    "New sign-ins",
    "Email",
    "unavailable",
    "Email about sign-ins is always on.",
  );
});

test("NotificationSettings says why a choice was refused", async () => {
  await open("components-forms-notificationsettings--change-refused", "input", "Mentions");
  expect(await hear("Space", 3)).toContain("Push is off for your organization.");
});

test("OrgChart reads each person with their reports and level", async () => {
  await open(
    "components-data-display-orgchart--playground",
    '[role="treeitem"][tabindex="0"]',
    "Org chart",
    "tree view",
    "Ben Ito",
    "Head of engineering",
    "2 direct reports",
    "collapsed",
    "level 2",
  );
  await press("ArrowRight", "Cal Okoye", "collapsed");
  await press("ArrowLeft", "Ben Ito");
  await press("ArrowDown", "expanded");
  await press("ArrowDown", "Eli Park", "level 3");
  await press("Space", "selected");
  await press("ArrowUp", "Ben Ito", "level 2");
});

test("OrgChart finds a person and moves to their card", async () => {
  await open("components-data-display-orgchart--playground", "input", "Find a person", "edit");
  await type("han");
  await press("ArrowDown", "Hana Sato");
  await press("Enter", "Hana Sato", "Platform engineer", "level 4");
});
