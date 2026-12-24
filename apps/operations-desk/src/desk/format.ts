const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const day = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

export const showMoney = (amount: number) => money.format(amount);
export const showDay = (date: string) => day.format(new Date(date));
export const showTime = (date: Date) => `Today, ${time.format(date)}`;
