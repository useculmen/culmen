import "./button.css";
import "./calendar.css";
import { describeCalendar, renderCalendarMarkup } from "@culmen/conformance/calendar";

describeCalendar(renderCalendarMarkup, { scripted: false });
