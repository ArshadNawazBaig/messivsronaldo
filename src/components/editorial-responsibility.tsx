import Link from "@/components/public-link";
import { publisherConfiguration } from "@/lib/publisher-config";
import { jsonLd, siteUrl } from "@/lib/site";
export function EditorialResponsibility() {
  const { editor } = publisherConfiguration(process.env);
  return <section id="editorial-responsibility" className="prose panel">
    <h2>Editorial responsibility</h2>
    <p>The Rivalry publishes under its publication name. Editorial responsibility covers the comparison definitions, source references, explanations and corrections on this website.</p>
    {editor && <section id="editor" data-editor-profile>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "Person", "@id": `${siteUrl}/about#editor`, name: editor.name, description: editor.biography, url: `${siteUrl}/about#editor`, ...(editor.profileUrl && { sameAs: [editor.profileUrl] }) }) }} />
      <h3>Editor: {editor.name}</h3>
      <p>{editor.biography}</p>
      {editor.profileUrl && <p><a href={editor.profileUrl} rel="me">Editor’s public profile</a></p>}
      <p><Link href="/contact">Contact the editor</Link></p>
    </section>}
    <h3>How the publication works</h3>
    <p>The site combines a sourced statistical baseline with match updates. Calculations use the displayed counting rules. Provider imports and publishing tools assist this process; a published total is not a claim that every underlying match event has been independently verified.</p>
    <p>Automated checks compare totals and detect inconsistent records. They cannot establish whether a source is correct. Readers can inspect the methodology, compare the linked evidence and submit a correction for editorial review.</p>
    <h3>Evidence and interpretation</h3>
    <p>Statistical calculations are reproducible from the linked records. Tactical explanations are editorial interpretations, not access to a team’s private instructions. An article’s sources support its factual claims; an interpretation should explain its reasoning and limits.</p>
    <p>We use software and AI assistance for drafting and calculations. These tools do not supply independent evidence. Material factual claims need a traceable source, and readers can challenge both the claim and its interpretation through the correction form.</p>
    <h3>Corrections and accountability</h3>
    <p>Reports reach a private support inbox. Accepted statistical corrections should include the reason and supporting source in the revision history. A report being received does not mean its proposed change has been accepted.</p>
    <p><Link href="/methodology">Sources &amp; methodology</Link> · <Link href="/updates">Published updates</Link> · <Link href="/contact">Contact and corrections</Link></p>
  </section>;
}
