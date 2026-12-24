"use client";

import { a2uiBasicCatalogId, a2uiBasicLogics } from "@culmen/core/adapters/a2ui";
import {
  AudioPlayer,
  Button,
  Card,
  CheckBox,
  ChoicePicker,
  Column,
  DateTimeInput,
  Divider,
  Icon,
  Image,
  List,
  Modal,
  Row,
  Slider,
  Tabs,
  Text,
  TextField,
  Video,
} from "./basic-components.tsx";
import type { A2uiCatalog, A2uiCatalogs } from "./types.ts";

export const a2uiBasicCatalog: A2uiCatalog = {
  ...a2uiBasicLogics[a2uiBasicCatalogId]!,
  components: {
    AudioPlayer,
    Button,
    Card,
    CheckBox,
    ChoicePicker,
    Column,
    DateTimeInput,
    Divider,
    Icon,
    Image,
    List,
    Modal,
    Row,
    Slider,
    Tabs,
    Text,
    TextField,
    Video,
  },
};

export const a2uiCatalogs: A2uiCatalogs = { [a2uiBasicCatalogId]: a2uiBasicCatalog };
