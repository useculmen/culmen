export const frameAddress = (page: string) =>
  URL.createObjectURL(new Blob([page], { type: "text/html" }));
