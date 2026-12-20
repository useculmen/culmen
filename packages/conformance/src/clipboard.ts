export const clipboardEvent = (type: "copy" | "cut" | "paste", data: DataTransfer) => {
  const event = new ClipboardEvent(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: data });
  return event;
};
