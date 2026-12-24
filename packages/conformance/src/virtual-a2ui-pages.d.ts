declare module "virtual:a2ui-pages" {
  export const pages: readonly {
    readonly name: string;
    readonly surface: import("@culmen/core/adapters/a2ui").A2uiSurface;
    readonly load: () => Promise<Readonly<Record<string, unknown>>>;
  }[];
}
