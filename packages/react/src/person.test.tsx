import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/checkbox-group.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/combobox.css";
import "@culmen/css/data-grid.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import "@culmen/css/menu.css";
import "@culmen/css/native-select.css";
import "@culmen/css/number-field.css";
import "@culmen/css/question.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/request-form.css";
import "@culmen/css/segmented-control.css";
import "@culmen/css/select.css";
import "@culmen/css/slider.css";
import "@culmen/css/switch.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import { describePerson } from "@culmen/conformance/person";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { ApprovalRequest } from "./approval-request/approval-request.tsx";
import { Button } from "./button/button.tsx";
import { CheckboxGroup } from "./checkbox-group/checkbox-group.tsx";
import { Combobox } from "./combobox/combobox.tsx";
import { DataGrid } from "./data-grid/data-grid.tsx";
import { DatePicker } from "./date-picker/date-picker.tsx";
import { FileUpload } from "./file-upload/file-upload.tsx";
import { Menu } from "./menu/index.ts";
import { NativeSelect } from "./native-select/native-select.tsx";
import { NumberField } from "./number-field/number-field.tsx";
import { Question } from "./question/question.tsx";
import { RadioGroup } from "./radio-group/radio-group.tsx";
import { RequestForm } from "./request-form/request-form.tsx";
import { SegmentedControl } from "./segmented-control/segmented-control.tsx";
import { Select } from "./select/select.tsx";
import { Slider } from "./slider/slider.tsx";
import { Switch } from "./switch/switch.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { TextField } from "./text-field/text-field.tsx";

describePerson((trip, container) => {
  const root = createRoot(container);
  flushSync(() =>
    root.render(
      <main>
        <TextField {...trip.name} />
        <TextArea {...trip.notes} />
        <NumberField {...trip.seats} />
        <Switch {...trip.alerts}>Tell me about delays</Switch>
        <RadioGroup {...trip.travel} />
        <CheckboxGroup {...trip.extras} />
        <Select {...trip.meal} />
        <Combobox {...trip.city} />
        <NativeSelect {...trip.next} />
        <Select {...trip.languages} />
        <TextField {...trip.booking} />
        <SegmentedControl {...trip.pace} />
        <Slider {...trip.budget} />
        <DatePicker {...trip.leaves} />
        <FileUpload {...trip.papers} />
        <Menu.Root>
          <Menu.Trigger>More</Menu.Trigger>
          <Menu.Content>
            <Menu.Item value="copy" onSelect={() => trip.onMenuSelect("copy")}>
              Copy the trip
            </Menu.Item>
          </Menu.Content>
        </Menu.Root>
        <Button>Done</Button>
        <ApprovalRequest {...trip.approval}>Two seats by boat.</ApprovalRequest>
        <Question {...trip.question} />
        <RequestForm {...trip.request} />
        <div style={{ blockSize: "20rem" }}>
          <DataGrid {...trip.stops} />
        </div>
      </main>,
    ),
  );

  return () => root.unmount();
});
