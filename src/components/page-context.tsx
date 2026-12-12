import { jsonLd, siteUrl } from "@/lib/site";
import { pageSemantics, type PageSemantics } from "@/lib/page-semantics";

export function PageContext(props: PageSemantics) {
  const { page, breadcrumb } = pageSemantics(props, siteUrl);
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(page) }} />
    {breadcrumb && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }} />}
  </>;
}
