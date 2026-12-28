import "./notification-settings.css";
import {
  describeNotificationSettings,
  renderNotificationSettingsMarkup,
} from "@culmen/conformance/notification-settings";

describeNotificationSettings(renderNotificationSettingsMarkup, { scripted: false });
