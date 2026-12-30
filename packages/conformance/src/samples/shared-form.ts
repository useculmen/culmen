import { yjsPeople, yjsRecords } from "@culmen/core/adapters/yjs";
import {
  defineFields,
  shareForm,
  type FormPlace,
  type FormRecord,
  type FormStartOf,
} from "@culmen/core/engines/form";
import { createRecordSteps } from "@culmen/core/engines/together";
import { editors, openPlaces } from "./together.ts";

export const eventFields = defineFields([
  { name: "title", label: "Title", type: "text", required: true },
  { name: "notes", label: "Notes", type: "text", multiline: true },
  { name: "room", label: "Room", type: "choice", options: ["Garden", "Library", "Studio"] },
  {
    name: "guests",
    label: "Guests",
    type: "list",
    rowLabel: "Guest",
    addLabel: "Add guest",
    fields: [{ name: "name", label: "Name", type: "text", required: true }],
  },
]);

const start: FormStartOf<typeof eventFields> = {
  title: "Summer dinner",
  notes: "Tables outside. Music from seven.",
  room: "Garden",
  guests: [{ name: "Ada Okafor" }],
};

export const openForm = () => {
  const { places, ...line } = openPlaces(editors.length);
  const { textFields, start: startOf, patches } = shareForm(eventFields);
  const [you, tom, planner] = places.map(({ doc, awareness }, index) => {
    const forms = yjsRecords<FormRecord<typeof eventFields>>(doc.getMap("forms"), { textFields });
    const people = yjsPeople<FormPlace>(awareness, editors[index]!, { tellEvery: 0 });
    const steps = createRecordSteps(forms, { textFields });
    const read = () => forms.records()[0]!;
    return {
      people,
      steps,
      read,
      subscribe: forms.subscribe,
      begin: () => forms.change([startOf("dinner", start)]),
      answer: (values: FormStartOf<typeof eventFields>) => steps.change(patches(read(), values)),
    };
  });
  you!.begin();
  return { ...line, you: you!, tom: tom!, planner: planner! };
};

export const openSharedForm = () => {
  const opened = openForm();
  opened.tom.people.moveTo({ field: "notes" });
  opened.planner.people.moveTo({ field: "guests" });
  return opened;
};
