export interface DiagramRenderer {
  render: (
    id: string,
    source: string,
    options: { config: Record<string, unknown> },
  ) => Promise<{ svg: string; width: number; height: number }>;
}

export interface DiagramLibrary {
  createMermaid: () => DiagramRenderer;
}

export type DiagramLoader = () => Promise<DiagramLibrary>;

export interface DiagramPicture {
  url: string;
  width: number;
  height: number;
}

const colors = {
  background: "bg-canvas",
  primaryColor: "accent-subtle",
  primaryTextColor: "fg-default",
  primaryBorderColor: "border-control",
  secondaryColor: "bg-surface",
  secondaryTextColor: "fg-default",
  secondaryBorderColor: "border-control",
  tertiaryColor: "bg-surface",
  tertiaryTextColor: "fg-default",
  tertiaryBorderColor: "border-default",
  textColor: "fg-default",
  lineColor: "fg-muted",
  noteBkgColor: "warning-subtle",
  noteTextColor: "fg-default",
  noteBorderColor: "warning-border",
};

const series = [1, 2, 3, 4, 5, 6].map((slot) => `chart-${slot}`);

const colorReader = (element: Element) => {
  const probe = document.createElement("span");
  probe.hidden = true;
  element.append(probe);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pixel = canvas.getContext("2d", { willReadFrequently: true })!;
  return {
    read: (token: string) => {
      probe.style.color = `var(--culmen-color-${token})`;
      pixel.clearRect(0, 0, 1, 1);
      pixel.fillStyle = getComputedStyle(probe).color;
      pixel.fillRect(0, 0, 1, 1);
      const [red, green, blue] = pixel.getImageData(0, 0, 1, 1).data;
      return `rgb(${red}, ${green}, ${blue})`;
    },
    stop: () => probe.remove(),
  };
};

export const diagramTheme = (element: Element): string => {
  const { read, stop } = colorReader(element);
  const palette = series.map(read);
  const theme = {
    ...Object.fromEntries(Object.entries(colors).map(([name, token]) => [name, read(token)])),
    seriesColorArray: palette,
    plotColorArray: palette,
    nodePaddingX: 12,
    nodePaddingY: 10,
  };
  stop();
  return JSON.stringify(theme);
};

const fixed = ["theme", "themeVariables", "themeCSS", "darkMode", "look", "fontFamily"];

const nameStarts = [/^accTitle\s*:/, /^(?:pie\s+(?:showData\s+)?)?title(?:\s*:)?(?=\s)/];

export const diagramName = (source: string): string | undefined => {
  const lines = source.split("\n").map((line) => line.trim());
  for (const start of nameStarts)
    for (const line of lines) {
      const found = start.exec(line);
      const name = found && line.slice(found[0].length).trim();
      if (name) return name;
    }
  return undefined;
};

export const drawDiagram = async (
  library: DiagramLibrary,
  source: string,
  theme: string,
): Promise<DiagramPicture> => {
  const { svg, width, height } = await library.createMermaid().render("diagram", source, {
    config: {
      startOnLoad: false,
      securityLevel: "strict",
      secure: fixed,
      theme: "base",
      themeVariables: JSON.parse(theme),
      flowchart: { nodeSpacing: 30, rankSpacing: 36 },
      output: { cssVariables: false },
    },
  });
  return { url: `data:image/svg+xml,${encodeURIComponent(svg)}`, width, height };
};
