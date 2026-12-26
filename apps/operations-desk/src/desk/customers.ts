import { defineFields, type FormValuesOf } from "@culmen/core/engines/form";
import { createSignal } from "solid-js";
import { customers } from "./sample.ts";

const countries = ["Germany", "India", "Nigeria"];

export const customerFields = defineFields([
  {
    name: "number",
    label: "Customer number",
    type: "text",
    unique: true,
    aliases: ["ID", "Kundennummer"],
  },
  { name: "name", label: "Name", type: "text", required: true, aliases: ["Company", "Firma"] },
  { name: "email", label: "Email", type: "email", required: true, unique: true },
  { name: "phone", label: "Phone", type: "text", aliases: ["Telefon"] },
  { name: "country", label: "Country", type: "choice", aliases: ["Land"], options: countries },
  { name: "spend", label: "Yearly spend", type: "number", aliases: ["Umsatz"] },
  { name: "joined", label: "Customer since", type: "date", aliases: ["Joined", "Kunde seit"] },
]);

export function createCustomers() {
  const [all, setAll] = createSignal(customers);
  const save = async (rows: readonly FormValuesOf<typeof customerFields>[]) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const known = new Map(all().map((customer) => [customer.id, customer]));
    const owners = new Map(all().map(({ email, id }) => [email, id]));
    const refused: { row: number; message: string }[] = [];
    let updated = 0;
    for (const [row, { number, ...given }] of rows.entries()) {
      const owner = owners.get(given.email);
      if (owner && number && number !== owner) {
        refused.push({ row, message: `This email belongs to customer ${owner}.` });
        continue;
      }
      const id = owner ?? number ?? crypto.randomUUID();
      const old = known.get(id);
      if (old) {
        updated += 1;
        owners.delete(old.email);
      }
      known.set(id, { city: "", ...old, ...given, id });
      owners.set(given.email, id);
    }
    setAll([...known.values()]);
    return { updated, refused };
  };
  return { all, save };
}
