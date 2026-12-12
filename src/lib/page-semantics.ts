import { players, type PlayerId } from "./football";

export const semanticContentUpdated = "2026-09-27";
export type Breadcrumb = { path: string; name: string };
export type PageSemantics = {
  path: string;
  title: string;
  description?: string;
  kind?: "WebPage" | "CollectionPage" | "AboutPage" | "ContactPage";
  breadcrumbs: Breadcrumb[];
  players?: readonly PlayerId[];
  mainEntityId?: string;
};

export function playerEntity(id: PlayerId, origin: string) {
  return { "@type": "Person", "@id": `${origin}/players/${id}#person`, name: players[id].name, url: new URL(`/players/${id}`, origin).href };
}

export function pageSemantics(input: PageSemantics, origin: string) {
  const url = new URL(input.path, origin).href;
  const breadcrumb = input.breadcrumbs.length > 1 ? {
    "@context": "https://schema.org", "@type": "BreadcrumbList", "@id": `${url}#breadcrumbs`,
    itemListElement: input.breadcrumbs.map((item, index) => ({
      "@type": "ListItem", position: index + 1, name: item.name, item: new URL(item.path, origin).href,
    })),
  } : undefined;
  return {
    page: {
      "@context": "https://schema.org", "@type": input.kind ?? "WebPage", "@id": `${url}#webpage`,
      url, name: input.title, ...(input.description && { description: input.description }), inLanguage: "en",
      isPartOf: { "@id": `${origin}/#website` }, publisher: { "@id": `${origin}/#publisher` },
      ...(breadcrumb && { breadcrumb: { "@id": breadcrumb["@id"] } }),
      ...(input.players?.length && { about: input.players.map(id => playerEntity(id, origin)) }),
      ...(input.mainEntityId && { mainEntity: { "@id": input.mainEntityId.startsWith("#") ? `${url}${input.mainEntityId}` : input.mainEntityId } }),
    },
    breadcrumb,
  };
}
