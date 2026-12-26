import "@culmen/css/page-header.css";
import { PageHeader, type PageHeaderProps } from "@culmen/solid/page-header";

export function DeskHeader(props: PageHeaderProps) {
  return (
    <PageHeader
      {...props}
      documentTitle={`${props.title} · Operations desk`}
      focus={!document.activeElement?.closest(".assistant")}
    />
  );
}
