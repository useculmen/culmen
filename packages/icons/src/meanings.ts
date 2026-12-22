import type { IconName } from "./names.ts";

export const iconMeanings: Record<IconName, { area: string; means: string; words: string[] }> = {
  add: {
    area: "interface",
    means: "Create or add something",
    words: ["plus", "new", "create"],
  },
  "add-circle": {
    area: "interface",
    means: "Add an item to a group",
    words: ["plus", "new"],
  },
  remove: {
    area: "interface",
    means: "Take one away without deleting it",
    words: ["minus", "subtract"],
  },
  close: {
    area: "interface",
    means: "Close this panel, dialog or tab",
    words: ["x", "dismiss", "cancel"],
  },
  "close-circle": {
    area: "interface",
    means: "Empty this field",
    words: ["clear", "reset"],
  },
  check: {
    area: "interface",
    means: "This is chosen or right",
    words: ["tick", "yes", "selected"],
  },
  "check-all": {
    area: "interface",
    means: "All of them are read or done",
    words: ["double tick", "read", "all"],
  },
  search: {
    area: "interface",
    means: "Find something",
    words: ["find", "magnifier", "look up"],
  },
  filter: {
    area: "interface",
    means: "Show only some items",
    words: ["narrow", "refine"],
  },
  "filter-off": {
    area: "interface",
    means: "Show every item again",
    words: ["clear filter", "unfiltered"],
  },
  sort: {
    area: "interface",
    means: "Change the order",
    words: ["order", "arrange"],
  },
  "sort-ascending": {
    area: "interface",
    means: "Smallest or first item on top",
    words: ["a to z", "low to high"],
  },
  "sort-descending": {
    area: "interface",
    means: "Largest or last item on top",
    words: ["z to a", "high to low"],
  },
  refresh: {
    area: "interface",
    means: "Get the latest version",
    words: ["reload", "sync", "update"],
  },
  undo: {
    area: "interface",
    means: "Take back the last change",
    words: ["back", "revert"],
  },
  redo: {
    area: "interface",
    means: "Bring the change back",
    words: ["again", "repeat change"],
  },
  share: {
    area: "interface",
    means: "Give someone else access",
    words: ["send to", "publish"],
  },
  "external-link": {
    area: "interface",
    means: "Opens somewhere else",
    words: ["new tab", "open outside"],
  },
  link: {
    area: "interface",
    means: "An address you can follow",
    words: ["url", "connect"],
  },
  unlink: {
    area: "interface",
    means: "Remove the link",
    words: ["break link", "disconnect"],
  },
  maximize: {
    area: "interface",
    means: "Make this larger",
    words: ["enlarge", "grow"],
  },
  minimize: {
    area: "interface",
    means: "Make this smaller",
    words: ["shrink", "reduce"],
  },
  fullscreen: {
    area: "interface",
    means: "Fill the whole screen",
    words: ["full view"],
  },
  "exit-fullscreen": {
    area: "interface",
    means: "Leave full screen",
    words: ["small view"],
  },
  "zoom-in": {
    area: "interface",
    means: "Look closer",
    words: ["magnify", "larger"],
  },
  "zoom-out": {
    area: "interface",
    means: "See more at once",
    words: ["smaller", "wider"],
  },
  "more-horizontal": {
    area: "interface",
    means: "More actions in a row or toolbar",
    words: ["dots", "overflow", "options"],
  },
  "more-vertical": {
    area: "interface",
    means: "More actions for one item",
    words: ["dots", "kebab", "options"],
  },
  menu: {
    area: "interface",
    means: "Open the navigation",
    words: ["hamburger", "navigation"],
  },
  "drag-handle": {
    area: "interface",
    means: "Hold here to move it",
    words: ["grip", "reorder", "move"],
  },
  settings: {
    area: "interface",
    means: "Change how the app works",
    words: ["preferences", "gear", "options"],
  },
  adjust: {
    area: "interface",
    means: "Fine-tune the values",
    words: ["sliders", "tune", "controls"],
  },
  login: {
    area: "interface",
    means: "Enter the account",
    words: ["sign in", "log in"],
  },
  logout: {
    area: "interface",
    means: "Leave the account",
    words: ["sign out", "log out"],
  },
  pin: {
    area: "interface",
    means: "Keep this in view",
    words: ["stick", "fix"],
  },
  unpin: {
    area: "interface",
    means: "Stop keeping this in view",
    words: ["unstick"],
  },
  bookmark: {
    area: "interface",
    means: "Save this place for later",
    words: ["read later", "keep"],
  },
  "bookmark-off": {
    area: "interface",
    means: "Forget this saved place",
    words: ["remove bookmark"],
  },
  favorite: {
    area: "interface",
    means: "One you love",
    words: ["heart", "love"],
  },
  "favorite-off": {
    area: "interface",
    means: "No longer a favorite",
    words: ["unheart"],
  },
  star: {
    area: "interface",
    means: "Rate or mark as important",
    words: ["rating", "important"],
  },
  "star-half": {
    area: "interface",
    means: "Half a point in a rating",
    words: ["half rating"],
  },
  "star-off": {
    area: "interface",
    means: "No longer marked",
    words: ["unstar"],
  },
  flag: {
    area: "interface",
    means: "Mark for attention",
    words: ["report", "mark"],
  },
  tag: {
    area: "interface",
    means: "A label on an item",
    words: ["label", "category"],
  },
  visible: {
    area: "interface",
    means: "People can see this",
    words: ["eye", "show", "view"],
  },
  hidden: {
    area: "interface",
    means: "People cannot see this",
    words: ["eye off", "hide", "private"],
  },
  "chevron-up": {
    area: "interface",
    means: "Close or go up one level",
    words: ["up"],
  },
  "chevron-down": {
    area: "interface",
    means: "Open or go down one level",
    words: ["down", "expand"],
  },
  "chevron-left": {
    area: "interface",
    means: "Go to the one before",
    words: ["left", "previous", "back"],
  },
  "chevron-right": {
    area: "interface",
    means: "Go to the next one",
    words: ["right", "next"],
  },
  "chevrons-left": {
    area: "interface",
    means: "Go to the first one",
    words: ["first", "start"],
  },
  "chevrons-right": {
    area: "interface",
    means: "Go to the last one",
    words: ["last", "end"],
  },
  "chevrons-up-down": {
    area: "interface",
    means: "Pick from a list",
    words: ["select", "choose"],
  },
  "arrow-up": {
    area: "interface",
    means: "Move or point up",
    words: ["up"],
  },
  "arrow-down": {
    area: "interface",
    means: "Move or point down",
    words: ["down"],
  },
  "arrow-left": {
    area: "interface",
    means: "Move or point left",
    words: ["left", "back"],
  },
  "arrow-right": {
    area: "interface",
    means: "Move or point right",
    words: ["right", "forward"],
  },
  "arrow-up-right": {
    area: "interface",
    means: "Goes out or increases",
    words: ["diagonal", "outgoing"],
  },
  "caret-down": {
    area: "interface",
    means: "This branch is open",
    words: ["open", "disclosure"],
  },
  "caret-right": {
    area: "interface",
    means: "This branch is closed",
    words: ["closed", "disclosure"],
  },
  "corner-down-left": {
    area: "interface",
    means: "The Enter key",
    words: ["return", "enter"],
  },
  home: {
    area: "interface",
    means: "Go to the start",
    words: ["house", "start"],
  },
  info: {
    area: "interface",
    means: "Something useful to know",
    words: ["details", "about", "notice"],
  },
  success: {
    area: "interface",
    means: "It worked",
    words: ["done", "complete", "ok"],
  },
  warning: {
    area: "interface",
    means: "Be careful",
    words: ["caution", "alert"],
  },
  error: {
    area: "interface",
    means: "Something went wrong",
    words: ["failed", "problem"],
  },
  help: {
    area: "interface",
    means: "Get an explanation",
    words: ["question", "support"],
  },
  "help-center": {
    area: "interface",
    means: "Talk to someone who can help",
    words: ["support", "lifebuoy"],
  },
  loading: {
    area: "interface",
    means: "Work is going on",
    words: ["spinner", "busy"],
  },
  pending: {
    area: "interface",
    means: "Waiting for its turn or an answer",
    words: ["waiting", "not yet"],
  },
  blocked: {
    area: "interface",
    means: "This cannot go on",
    words: ["forbidden", "not allowed", "ban"],
  },
  circle: {
    area: "interface",
    means: "A plain round shape",
    words: ["round", "idle"],
  },
  "circle-dashed": {
    area: "interface",
    means: "Not started or empty",
    words: ["draft", "placeholder"],
  },
  "circle-dot": {
    area: "interface",
    means: "The current one",
    words: ["radio", "active"],
  },
  square: {
    area: "interface",
    means: "A plain square shape",
    words: ["box"],
  },
  checkbox: {
    area: "interface",
    means: "A choice that is on",
    words: ["tick box", "option"],
  },
  list: {
    area: "interface",
    means: "Show items as rows",
    words: ["rows", "bullets"],
  },
  grid: {
    area: "interface",
    means: "Show items as tiles",
    words: ["tiles", "gallery"],
  },
  sidebar: {
    area: "interface",
    means: "Show or hide the left panel",
    words: ["panel", "left"],
  },
  "sidebar-right": {
    area: "interface",
    means: "Show or hide the right panel",
    words: ["panel", "right"],
  },
  columns: {
    area: "interface",
    means: "Show items side by side",
    words: ["split", "layout"],
  },
  notification: {
    area: "interface",
    means: "Something new for you",
    words: ["bell", "alert", "reminder"],
  },
  "notification-off": {
    area: "interface",
    means: "No alerts from here",
    words: ["bell off", "silent"],
  },
  command: {
    area: "interface",
    means: "The Command key or command list",
    words: ["cmd", "shortcut"],
  },
  swap: {
    area: "interface",
    means: "Trade two things",
    words: ["exchange", "switch"],
  },
  import: {
    area: "files",
    means: "Bring data in",
    words: ["load", "bring in"],
  },
  export: {
    area: "files",
    means: "Take data out",
    words: ["save out", "extract"],
  },
  edit: {
    area: "files",
    means: "Change the content",
    words: ["pencil", "rename", "modify"],
  },
  delete: {
    area: "files",
    means: "Remove for good",
    words: ["bin", "trash", "erase"],
  },
  copy: {
    area: "files",
    means: "Make another one",
    words: ["duplicate", "clone"],
  },
  copied: {
    area: "files",
    means: "The copy is ready to paste",
    words: ["copy done"],
  },
  cut: {
    area: "files",
    means: "Take out to paste elsewhere",
    words: ["scissors"],
  },
  paste: {
    area: "files",
    means: "Put in what was copied",
    words: ["clipboard", "insert"],
  },
  save: {
    area: "files",
    means: "Keep the changes",
    words: ["store", "disk"],
  },
  download: {
    area: "files",
    means: "Save it to this device",
    words: ["get", "save"],
  },
  upload: {
    area: "files",
    means: "Send a file from this device",
    words: ["send up", "add file"],
  },
  attach: {
    area: "files",
    means: "Add a file to this message",
    words: ["paperclip", "attachment"],
  },
  print: {
    area: "files",
    means: "Put it on paper",
    words: ["printer", "paper"],
  },
  archive: {
    area: "files",
    means: "Put away but keep",
    words: ["store", "box"],
  },
  folder: {
    area: "files",
    means: "A place for files",
    words: ["directory"],
  },
  "folder-open": {
    area: "files",
    means: "The folder you are in",
    words: ["open directory"],
  },
  "folder-add": {
    area: "files",
    means: "Make a new folder",
    words: ["new directory"],
  },
  file: {
    area: "files",
    means: "Any kind of file",
    words: ["page"],
  },
  document: {
    area: "files",
    means: "Something to read",
    words: ["text", "page", "article"],
  },
  "file-code": {
    area: "files",
    means: "A file with code",
    words: ["source", "script"],
  },
  "file-zip": {
    area: "files",
    means: "Many files in one",
    words: ["archive", "compressed"],
  },
  bold: {
    area: "files",
    means: "Make the text heavier",
    words: ["strong", "thick"],
  },
  italic: {
    area: "files",
    means: "Slant the text",
    words: ["emphasis", "slanted"],
  },
  underline: {
    area: "files",
    means: "Draw a line under the text",
    words: ["underscore"],
  },
  strikethrough: {
    area: "files",
    means: "Draw a line through the text",
    words: ["crossed out"],
  },
  heading: {
    area: "files",
    means: "Make this line a title",
    words: ["title", "header"],
  },
  typography: {
    area: "files",
    means: "Choose the typeface",
    words: ["font", "letters"],
  },
  "text-size": {
    area: "files",
    means: "Make text larger or smaller",
    words: ["font size"],
  },
  "align-left": {
    area: "files",
    means: "Line text up on the left",
    words: ["left"],
  },
  "align-center": {
    area: "files",
    means: "Put text in the middle",
    words: ["center", "middle"],
  },
  "align-right": {
    area: "files",
    means: "Line text up on the right",
    words: ["right"],
  },
  "align-justified": {
    area: "files",
    means: "Fill the line edge to edge",
    words: ["justify"],
  },
  "indent-increase": {
    area: "files",
    means: "Move the line in",
    words: ["nest", "tab"],
  },
  "indent-decrease": {
    area: "files",
    means: "Move the line out",
    words: ["outdent"],
  },
  "list-numbers": {
    area: "files",
    means: "A list in order",
    words: ["ordered list", "steps"],
  },
  quote: {
    area: "files",
    means: "Someone else's words",
    words: ["citation", "blockquote"],
  },
  notes: {
    area: "files",
    means: "Something written down",
    words: ["memo", "notebook"],
  },
  book: {
    area: "files",
    means: "Something longer to read",
    words: ["manual", "guide", "docs"],
  },
  news: {
    area: "files",
    means: "What is new",
    words: ["article", "newspaper"],
  },
  "clipboard-list": {
    area: "files",
    means: "A form or checklist to go through",
    words: ["form", "survey"],
  },
  crop: {
    area: "files",
    means: "Cut the edges away",
    words: ["trim", "frame"],
  },
  rotate: {
    area: "files",
    means: "Turn it around",
    words: ["turn", "spin"],
  },
  palette: {
    area: "files",
    means: "Choose the colors",
    words: ["color", "paint"],
  },
  theme: {
    area: "files",
    means: "Change the look",
    words: ["brush", "appearance", "style"],
  },
  contrast: {
    area: "files",
    means: "Light against dark",
    words: ["brightness"],
  },
  template: {
    area: "files",
    means: "A ready-made start",
    words: ["layout", "starter"],
  },
  signature: {
    area: "files",
    means: "A name signed by hand",
    words: ["sign", "autograph"],
  },
  draft: {
    area: "files",
    means: "Not finished yet",
    words: ["unfinished", "sketch"],
  },
  "comment-resolved": {
    area: "files",
    means: "The discussion is settled",
    words: ["resolved", "closed comment"],
  },
  version: {
    area: "files",
    means: "An earlier state of this",
    words: ["revision", "history"],
  },
  agent: {
    area: "agents",
    means: "An AI that does work",
    words: ["robot", "bot", "assistant"],
  },
  agents: {
    area: "agents",
    means: "Several agents working together",
    words: ["bots", "multi-agent"],
  },
  generate: {
    area: "agents",
    means: "Make it with AI",
    words: ["sparkles", "create", "magic"],
  },
  "auto-fix": {
    area: "agents",
    means: "Let AI repair it",
    words: ["wand", "magic", "repair"],
  },
  reasoning: {
    area: "agents",
    means: "How the agent is thinking",
    words: ["brain", "thinking", "thought"],
  },
  idea: {
    area: "agents",
    means: "A suggestion to try",
    words: ["bulb", "tip", "suggestion"],
  },
  plan: {
    area: "agents",
    means: "The steps to take",
    words: ["checklist", "steps"],
  },
  run: {
    area: "agents",
    means: "Start the work",
    words: ["start", "execute"],
  },
  approval: {
    area: "agents",
    means: "A person allows it",
    words: ["allow", "permit", "sign off", "shield check"],
  },
  rejection: {
    area: "agents",
    means: "A person says no",
    words: ["deny", "refuse", "decline"],
  },
  checkpoint: {
    area: "agents",
    means: "A point to return to",
    words: ["restore point", "snapshot"],
  },
  handoff: {
    area: "agents",
    means: "Pass work to someone",
    words: ["transfer", "delegate"],
  },
  memory: {
    area: "agents",
    means: "What an agent remembers",
    words: ["recall", "remember"],
  },
  tool: {
    area: "agents",
    means: "Something an agent can use",
    words: ["wrench", "function"],
  },
  replay: {
    area: "agents",
    means: "Watch what happened again",
    words: ["playback", "trace"],
  },
  workflow: {
    area: "agents",
    means: "Steps that follow each other",
    words: ["automation", "process"],
  },
  trigger: {
    area: "agents",
    means: "What starts a workflow",
    words: ["event", "start"],
  },
  prompt: {
    area: "agents",
    means: "What you ask the AI",
    words: ["instruction", "input"],
  },
  model: {
    area: "agents",
    means: "The AI that answers",
    words: ["network", "llm"],
  },
  context: {
    area: "agents",
    means: "What the AI can see now",
    words: ["window", "scope"],
  },
  knowledge: {
    area: "agents",
    means: "What the AI can look up",
    words: ["library", "docs"],
  },
  source: {
    area: "agents",
    means: "Where an answer came from",
    words: ["origin", "reference"],
  },
  citation: {
    area: "agents",
    means: "A numbered reference",
    words: ["footnote", "reference"],
  },
  evaluate: {
    area: "agents",
    means: "Check how good the answers are",
    words: ["eval", "test", "score"],
  },
  guardrail: {
    area: "agents",
    means: "A limit the agent must respect",
    words: ["safety", "limit", "fence"],
  },
  budget: {
    area: "agents",
    means: "How much may be spent",
    words: ["cost", "limit", "spend"],
  },
  artifact: {
    area: "agents",
    means: "Something the AI made",
    words: ["output", "result"],
  },
  skill: {
    area: "agents",
    means: "Something an agent has learned to do",
    words: ["ability", "plugin"],
  },
  queue: {
    area: "agents",
    means: "What is waiting to be done",
    words: ["backlog", "waiting"],
  },
  takeover: {
    area: "agents",
    means: "A person takes control",
    words: ["intervene", "step in"],
  },
  instant: {
    area: "agents",
    means: "Happens right away",
    words: ["bolt", "fast", "quick"],
  },
  message: {
    area: "chat",
    means: "Talk with someone",
    words: ["chat", "talk"],
  },
  conversation: {
    area: "chat",
    means: "Messages back and forth",
    words: ["chat", "discussion"],
  },
  comment: {
    area: "chat",
    means: "A remark on something",
    words: ["remark", "feedback"],
  },
  mention: {
    area: "chat",
    means: "Call someone by name",
    words: ["at", "notify"],
  },
  channel: {
    area: "chat",
    means: "A place for one topic",
    words: ["hash", "room"],
  },
  send: {
    area: "chat",
    means: "Send it off",
    words: ["submit", "paper plane"],
  },
  reply: {
    area: "chat",
    means: "Answer this message",
    words: ["respond", "answer"],
  },
  forward: {
    area: "chat",
    means: "Pass this message on",
    words: ["pass on"],
  },
  mail: {
    area: "chat",
    means: "Email",
    words: ["envelope", "letter"],
  },
  "mail-open": {
    area: "chat",
    means: "An email that was read",
    words: ["read", "opened"],
  },
  inbox: {
    area: "chat",
    means: "Where new things arrive",
    words: ["incoming", "tray"],
  },
  person: {
    area: "chat",
    means: "One person",
    words: ["user", "profile"],
  },
  people: {
    area: "chat",
    means: "More than one person",
    words: ["users", "group"],
  },
  "person-add": {
    area: "chat",
    means: "Invite someone",
    words: ["user add", "invite"],
  },
  "person-check": {
    area: "chat",
    means: "This person is confirmed",
    words: ["user check", "verified"],
  },
  "person-remove": {
    area: "chat",
    means: "Take someone out",
    words: ["user remove", "kick"],
  },
  account: {
    area: "chat",
    means: "Your own profile",
    words: ["user", "me"],
  },
  identity: {
    area: "chat",
    means: "Proof of who someone is",
    words: ["id", "badge", "card"],
  },
  team: {
    area: "chat",
    means: "People who work together",
    words: ["group", "crew"],
  },
  role: {
    area: "chat",
    means: "What a person may do",
    words: ["permission", "access"],
  },
  reaction: {
    area: "chat",
    means: "Answer with an emoji",
    words: ["smile", "emoji"],
  },
  like: {
    area: "chat",
    means: "This is good",
    words: ["thumbs up", "good"],
  },
  dislike: {
    area: "chat",
    means: "This is not good",
    words: ["thumbs down", "bad"],
  },
  call: {
    area: "chat",
    means: "Talk by phone",
    words: ["phone", "ring"],
  },
  announcement: {
    area: "chat",
    means: "News for everyone",
    words: ["megaphone", "broadcast"],
  },
  translate: {
    area: "chat",
    means: "Put it in another language",
    words: ["translation"],
  },
  language: {
    area: "chat",
    means: "Choose the language",
    words: ["locale"],
  },
  "emoji-add": {
    area: "chat",
    means: "Add a reaction",
    words: ["react", "emoji"],
  },
  mute: {
    area: "chat",
    means: "Stop hearing from this",
    words: ["silence"],
  },
  thread: {
    area: "chat",
    means: "Replies kept together",
    words: ["replies", "nested"],
  },
  table: {
    area: "data",
    means: "Rows and columns",
    words: ["spreadsheet", "rows"],
  },
  "row-add": {
    area: "data",
    means: "Add a row",
    words: ["insert row"],
  },
  "column-add": {
    area: "data",
    means: "Add a column",
    words: ["insert column"],
  },
  pivot: {
    area: "data",
    means: "Turn rows into columns",
    words: ["cross table", "summarize"],
  },
  formula: {
    area: "data",
    means: "A value that is worked out",
    words: ["function", "calculate"],
  },
  group: {
    area: "data",
    means: "Keep items together",
    words: ["cluster", "combine"],
  },
  chart: {
    area: "data",
    means: "Compare amounts",
    words: ["bar chart", "graph"],
  },
  "chart-line": {
    area: "data",
    means: "Change over time",
    words: ["line graph", "trend"],
  },
  "chart-area": {
    area: "data",
    means: "Amount over time",
    words: ["area graph"],
  },
  "chart-pie": {
    area: "data",
    means: "Parts of a whole",
    words: ["donut", "share"],
  },
  "chart-scatter": {
    area: "data",
    means: "How two values relate",
    words: ["dots", "correlation"],
  },
  funnel: {
    area: "data",
    means: "How many are left at each step",
    words: ["conversion", "stages"],
  },
  heatmap: {
    area: "data",
    means: "Where values are high",
    words: ["density", "matrix"],
  },
  "trending-up": {
    area: "data",
    means: "Going up",
    words: ["growth", "increase"],
  },
  "trending-down": {
    area: "data",
    means: "Going down",
    words: ["decline", "decrease"],
  },
  dashboard: {
    area: "data",
    means: "The main numbers together",
    words: ["overview", "home"],
  },
  metric: {
    area: "data",
    means: "One number to watch",
    words: ["gauge", "kpi"],
  },
  target: {
    area: "data",
    means: "The number to reach",
    words: ["aim", "bullseye"],
  },
  database: {
    area: "data",
    means: "Where data is stored",
    words: ["storage", "sql"],
  },
  percent: {
    area: "data",
    means: "A share of a hundred",
    words: ["percentage", "rate"],
  },
  calculator: {
    area: "data",
    means: "Work out a sum",
    words: ["math", "sum"],
  },
  number: {
    area: "data",
    means: "A field for numbers",
    words: ["digits", "numeric"],
  },
  "text-field": {
    area: "data",
    means: "A field for text",
    words: ["input", "cursor"],
  },
  "date-field": {
    area: "data",
    means: "A field for dates",
    words: ["day", "input"],
  },
  json: {
    area: "data",
    means: "Data written as code",
    words: ["object", "data"],
  },
  image: {
    area: "media",
    means: "A picture",
    words: ["photo", "picture"],
  },
  camera: {
    area: "media",
    means: "Take a picture",
    words: ["photo", "capture"],
  },
  video: {
    area: "media",
    means: "Moving pictures",
    words: ["clip", "recording"],
  },
  "video-off": {
    area: "media",
    means: "The camera is off",
    words: ["no video"],
  },
  microphone: {
    area: "media",
    means: "Speak or record",
    words: ["mic", "voice", "dictate"],
  },
  "microphone-off": {
    area: "media",
    means: "The microphone is off",
    words: ["muted", "no mic"],
  },
  volume: {
    area: "media",
    means: "Sound is on",
    words: ["speaker", "sound"],
  },
  "volume-off": {
    area: "media",
    means: "Sound is off",
    words: ["mute", "silent"],
  },
  headphones: {
    area: "media",
    means: "Listen in private",
    words: ["headset", "audio"],
  },
  music: {
    area: "media",
    means: "A song",
    words: ["audio", "note"],
  },
  movie: {
    area: "media",
    means: "A film",
    words: ["film", "cinema"],
  },
  play: {
    area: "media",
    means: "Start the sound or video",
    words: ["start"],
  },
  pause: {
    area: "media",
    means: "Stop for a moment",
    words: ["hold"],
  },
  stop: {
    area: "media",
    means: "End it",
    words: ["halt", "end"],
  },
  record: {
    area: "media",
    means: "Save the sound or video",
    words: ["capture"],
  },
  "skip-next": {
    area: "media",
    means: "Go to the next track",
    words: ["next"],
  },
  "skip-previous": {
    area: "media",
    means: "Go to the track before",
    words: ["previous"],
  },
  "fast-forward": {
    area: "media",
    means: "Move ahead quickly",
    words: ["ahead", "speed"],
  },
  rewind: {
    area: "media",
    means: "Move back quickly",
    words: ["back"],
  },
  repeat: {
    area: "media",
    means: "Play it again and again",
    words: ["loop"],
  },
  shuffle: {
    area: "media",
    means: "Play in a mixed order",
    words: ["random", "mix"],
  },
  caption: {
    area: "media",
    means: "Words shown with the video",
    words: ["subtitles", "cc"],
  },
  "screen-share": {
    area: "media",
    means: "Show others this screen",
    words: ["present", "cast"],
  },
  desktop: {
    area: "media",
    means: "A computer screen",
    words: ["monitor", "computer"],
  },
  mobile: {
    area: "media",
    means: "A phone screen",
    words: ["phone", "smartphone"],
  },
  tablet: {
    area: "media",
    means: "A tablet screen",
    words: ["device"],
  },
  keyboard: {
    area: "media",
    means: "Type or use shortcuts",
    words: ["keys", "typing"],
  },
  wifi: {
    area: "media",
    means: "Connected",
    words: ["online", "network"],
  },
  "wifi-off": {
    area: "media",
    means: "Not connected",
    words: ["offline", "no network"],
  },
  power: {
    area: "media",
    means: "Turn it on or off",
    words: ["on", "off", "shut down"],
  },
  battery: {
    area: "media",
    means: "How much charge is left",
    words: ["charge", "energy"],
  },
  lock: {
    area: "developer",
    means: "Kept private",
    words: ["secure", "private"],
  },
  unlock: {
    area: "developer",
    means: "No longer locked",
    words: ["open"],
  },
  protection: {
    area: "developer",
    means: "Keeps things safe",
    words: ["shield", "security"],
  },
  key: {
    area: "developer",
    means: "Gives access",
    words: ["secret", "api key"],
  },
  fingerprint: {
    area: "developer",
    means: "Prove it with a finger",
    words: ["biometric", "touch"],
  },
  password: {
    area: "developer",
    means: "Secret characters",
    words: ["passcode", "pin code"],
  },
  server: {
    area: "developer",
    means: "A computer that serves others",
    words: ["host", "machine"],
  },
  cloud: {
    area: "developer",
    means: "Stored online",
    words: ["online", "hosting"],
  },
  "cloud-upload": {
    area: "developer",
    means: "Send it to the cloud",
    words: ["sync", "back up"],
  },
  code: {
    area: "developer",
    means: "Written for computers",
    words: ["source", "develop"],
  },
  terminal: {
    area: "developer",
    means: "Type commands to the computer",
    words: ["console", "shell"],
  },
  bug: {
    area: "developer",
    means: "Something that does not work",
    words: ["issue", "defect"],
  },
  "git-branch": {
    area: "developer",
    means: "A separate line of code",
    words: ["branch", "fork"],
  },
  "git-commit": {
    area: "developer",
    means: "One saved change",
    words: ["commit"],
  },
  "git-pull-request": {
    area: "developer",
    means: "A change to review",
    words: ["merge request", "pr"],
  },
  package: {
    area: "developer",
    means: "Code that others can install",
    words: ["box", "library", "module"],
  },
  api: {
    area: "developer",
    means: "How programs talk to it",
    words: ["endpoint"],
  },
  processor: {
    area: "developer",
    means: "Computing power",
    words: ["cpu", "chip"],
  },
  integration: {
    area: "developer",
    means: "Connects to another service",
    words: ["plug", "connector"],
  },
  "qr-code": {
    area: "developer",
    means: "Scan this with a phone",
    words: ["scan"],
  },
  webhook: {
    area: "developer",
    means: "Tells another app what happened",
    words: ["callback", "event"],
  },
  deploy: {
    area: "developer",
    means: "Put a new version live",
    words: ["release", "ship"],
  },
  log: {
    area: "developer",
    means: "What happened, line by line",
    words: ["events", "output"],
  },
  audit: {
    area: "developer",
    means: "Look through the record",
    words: ["inspect", "review"],
  },
  test: {
    area: "developer",
    means: "Try it out safely",
    words: ["flask", "experiment", "beta"],
  },
  layers: {
    area: "developer",
    means: "Things stacked on each other",
    words: ["stack", "levels"],
  },
  calendar: {
    area: "planning",
    means: "Dates and events",
    words: ["date", "schedule"],
  },
  "calendar-add": {
    area: "planning",
    means: "Plan an event",
    words: ["new event", "schedule"],
  },
  clock: {
    area: "planning",
    means: "The time of day",
    words: ["time", "hour"],
  },
  history: {
    area: "planning",
    means: "What happened before",
    words: ["past", "recent"],
  },
  alarm: {
    area: "planning",
    means: "Tell me at this time",
    words: ["wake", "reminder"],
  },
  wait: {
    area: "planning",
    means: "This takes a while",
    words: ["hourglass", "delay"],
  },
  timeline: {
    area: "planning",
    means: "Work over time",
    words: ["gantt", "schedule"],
  },
  milestone: {
    area: "planning",
    means: "A date that matters",
    words: ["marker", "diamond"],
  },
  dependency: {
    area: "planning",
    means: "This waits for that",
    words: ["blocked by", "relation"],
  },
  task: {
    area: "planning",
    means: "A piece of work to do",
    words: ["to-do", "job"],
  },
  subtask: {
    area: "planning",
    means: "A smaller part of a task",
    words: ["child", "step"],
  },
  kanban: {
    area: "planning",
    means: "Cards that move across columns",
    words: ["board"],
  },
  deadline: {
    area: "planning",
    means: "When it must be ready",
    words: ["due date", "overdue"],
  },
  priority: {
    area: "planning",
    means: "How important it is",
    words: ["urgency", "importance"],
  },
  goal: {
    area: "planning",
    means: "What we want to reach",
    words: ["objective", "summit"],
  },
  launch: {
    area: "planning",
    means: "Set it going",
    words: ["rocket", "start", "go live"],
  },
  streak: {
    area: "planning",
    means: "Many days in a row",
    words: ["flame", "fire", "hot"],
  },
  achievement: {
    area: "planning",
    means: "Something earned",
    words: ["award", "medal", "badge"],
  },
  recurring: {
    area: "planning",
    means: "Happens on a schedule",
    words: ["repeats", "cycle"],
  },
  bag: {
    area: "commerce",
    means: "Things to buy",
    words: ["cart", "basket", "shop"],
  },
  payment: {
    area: "commerce",
    means: "Pay by card",
    words: ["credit card", "pay"],
  },
  receipt: {
    area: "commerce",
    means: "Proof that you paid",
    words: ["bill", "proof"],
  },
  wallet: {
    area: "commerce",
    means: "Where the money is",
    words: ["balance", "money"],
  },
  gift: {
    area: "commerce",
    means: "Something to give",
    words: ["present", "reward"],
  },
  delivery: {
    area: "commerce",
    means: "On its way to someone",
    words: ["truck", "shipping"],
  },
  dollar: {
    area: "commerce",
    means: "An amount of money",
    words: ["currency", "price", "money"],
  },
  invoice: {
    area: "commerce",
    means: "A request to be paid",
    words: ["bill"],
  },
  refund: {
    area: "commerce",
    means: "Money given back",
    words: ["return", "reimburse"],
  },
  subscription: {
    area: "commerce",
    means: "Paid again each period",
    words: ["plan", "renewal"],
  },
  location: {
    area: "places",
    means: "A place on the map",
    words: ["pin", "address", "place"],
  },
  map: {
    area: "places",
    means: "Find the way",
    words: ["directions", "atlas"],
  },
  compass: {
    area: "places",
    means: "Explore what is there",
    words: ["explore", "discover"],
  },
  navigation: {
    area: "places",
    means: "The direction to go",
    words: ["direction", "gps"],
  },
  globe: {
    area: "places",
    means: "The whole world or the web",
    words: ["world", "web", "internet"],
  },
  building: {
    area: "places",
    means: "An organization or its office",
    words: ["company", "office"],
  },
  business: {
    area: "places",
    means: "Work and jobs",
    words: ["briefcase", "job"],
  },
  education: {
    area: "places",
    means: "Learning and schools",
    words: ["school", "graduation", "course"],
  },
  sun: {
    area: "places",
    means: "Light mode or daytime",
    words: ["light", "day"],
  },
  moon: {
    area: "places",
    means: "Dark mode or night",
    words: ["dark", "night"],
  },
  weather: {
    area: "places",
    means: "Conditions outside",
    words: ["forecast", "cloud"],
  },
  health: {
    area: "places",
    means: "How well something is",
    words: ["heartbeat", "status", "vitals"],
  },
};
