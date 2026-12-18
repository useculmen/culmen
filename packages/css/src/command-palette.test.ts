import "./command-palette.css";
import {
  describeCommandPalette,
  renderCommandPaletteMarkup,
} from "@culmen/conformance/command-palette";

describeCommandPalette(renderCommandPaletteMarkup, { scripted: false });
