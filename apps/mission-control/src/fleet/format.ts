const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

export const showTime = (at: number) => time.format(at);
