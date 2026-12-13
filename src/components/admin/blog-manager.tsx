"use client";
import { AdminPageHeader } from "./page-header";
/* eslint-disable @next/next/no-img-element -- Linked covers load directly and existing draft media require session cookies. */
import { Select } from "@/components/ui/select";
import { AdminPagination, useTablePagination } from "./pagination";
import { useEffect, useId, useState } from "react";
import { ArrowUpRight, ChevronDown, FileText, ImagePlus, Plus, Save, Send, Trash2, Undo2, Eye, Pencil, Search } from "lucide-react";
import { articleTags, emptyDocument, documentText, type BlogDraft, type BlogPost, type BlogCommand } from "@/lib/blog/model";
import { articleWordCount } from "@/lib/blog/word-count";
import { RichBody } from "@/components/blog/rich-body";
import { ArticleTags } from "@/components/blog/article-tags";
import { BlogRichEditor } from "./blog-rich-editor";
import { ImageLinkForm } from "./blog-image-form";
import styles from "./blog.module.css";

function status(post: BlogPost) { return post.deleted ? "Trash" : post.published ? post.draftChanged ? "Unpublished changes" : "Published" : "Draft"; }
function newPost(): BlogPost {
  return { id: crypto.randomUUID(), locale: "en", slug: "", revision: 0, draft: { title: "", description: "", category: "Analysis", tags: [], summary: "", body: emptyDocument, image: null, citations: [] }, published: null, deleted: false, draftChanged: false, createdAt: "", updatedAt: "" };
}
export default function BlogManager() {
  const [posts, setPosts] = useState<BlogPost[]>([]); const [selected, setSelected] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [dirty, setDirty] = useState(false); const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState(""); const [filter, setFilter] = useState("all"); const [reload, setReload] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(true);
  useEffect(() => {
    if (!libraryOpen) document.querySelector<HTMLElement>('section[aria-label="Article editor"]')?.focus({ preventScroll: true });
  }, [libraryOpen, selected?.id]);
  const libraryId = useId();
  useEffect(() => {
    let active = true;
    fetch("/api/admin/blog", { cache: "no-store" }).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Articles could not be loaded."); if (active) setPosts(data.posts); }).catch(error => { if (active) setError(error.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);
  useEffect(() => {
    if (!dirty && !busy) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const click = (event: MouseEvent) => {
      const anchor = (event.target as Element)?.closest?.("a");
      if (!anchor || anchor.target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey || anchor.getAttribute("href")?.startsWith("#")) return;
      if (busy || !window.confirm("You have unsaved article changes. Leave this page and discard them?")) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", unload); document.addEventListener("click", click, true);
    return () => { window.removeEventListener("beforeunload", unload); document.removeEventListener("click", click, true); };
  }, [dirty, busy]);
  function canLeave() { return !busy && (!dirty || window.confirm("Discard unsaved changes to this article?")); }
  function open(post: BlogPost) { if (canLeave()) { setSelected(post); setDirty(false); setError(""); setLibraryOpen(false); } }
  const shown = posts.filter(post => (filter === "trash" ? post.deleted : !post.deleted && (filter === "all" || filter === "published" && !!post.published || filter === "draft" && (!post.published || post.draftChanged))) && `${post.draft.title} ${post.slug} ${post.draft.tags?.join(" ") ?? ""}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const activePosts = posts.filter(post => !post.deleted);
  const pagination = useTablePagination(shown, `${filter}:${query}`);
  return <div className={`page-container admin-page ${styles.workspace}`}>

    <AdminPageHeader title="Blog editor" description="Write, refine and publish your next story." actions={<button className="admin-button primary" disabled={busy || loading} onClick={() => open(newPost())}><Plus size={17}/> New article</button>}/>
    <div className={styles.layout}>
      <aside className={styles.library} aria-label="Article library" data-expanded={libraryOpen}>
        <div className={styles.libraryHeading}><h2><FileText size={17}/> Articles <span>{activePosts.length}</span></h2><button className={`admin-button ${styles.libraryToggle}`} type="button" aria-expanded={libraryOpen} aria-controls={libraryId} onClick={() => setLibraryOpen(value => !value)}>{libraryOpen ? "Hide articles" : "Browse articles"}<ChevronDown size={16}/></button></div>
        <div id={libraryId} className={styles.libraryContent}>
          <div className={styles.libraryFilters}>
            <label className={`admin-field ${styles.filterField}`}>Show<Select label="Show articles" value={filter} onValueChange={setFilter} options={[{value:"all",label:"All articles"},{value:"published",label:"Published"},{value:"draft",label:"Drafts & changes"},{value:"trash",label:"Trash"}]}/></label>
            <label className={`admin-field ${styles.searchField}`}>Search articles<span className={styles.search}><Search size={16}/><input aria-label="Search articles" placeholder="Search by title, slug or tag…" value={query} onChange={event => setQuery(event.target.value)}/></span></label>
          </div>
          <div className={styles.libraryCount}><span>{shown.length} {shown.length === 1 ? "article" : "articles"}</span><span>{activePosts.filter(post => !!post.published).length} published</span></div>
          {loading && <p role="status" className="admin-help">Loading articles…</p>}
          {error && <div role="alert"><p className="admin-message error">{error}</p><button className="admin-button" onClick={() => { setLoading(true); setError(""); setReload(value => value + 1); }}>Retry</button></div>}
          {!loading && !error && <><div className="admin-table-wrap" role="region" aria-label="Article records" tabIndex={0}><table className="admin-table"><caption className="sr-only">Articles</caption><thead><tr><th scope="col">Article</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col">Updated (UTC)</th><th scope="col">Manage</th></tr></thead><tbody>{pagination.rows.map(post => <tr key={post.id} data-selected={selected?.id === post.id}><th scope="row" className="admin-cell-text"><button type="button" className="admin-row-link" disabled={busy} onClick={() => open(post)}>{post.draft.title || "Untitled article"}</button><small>{post.slug}</small></th><td>{post.draft.category}</td><td><span className="admin-status">{status(post)}</span></td><td><time dateTime={post.updatedAt}>{post.updatedAt.slice(0, 10)}</time></td><td><button type="button" className="admin-button" disabled={busy} onClick={() => open(post)} aria-label={`Edit ${post.draft.title || "untitled article"}`}><Pencil size={13}/> Edit</button></td></tr>)}</tbody></table></div><AdminPagination label="Articles" {...pagination} disabled={busy}/></>}
          {!loading && !error && !shown.length && <p className={styles.noResults}>No articles match this view.</p>}
        </div>
      </aside>
      {selected && <ArticleEditor key={`${selected.id}:${selected.revision}`} post={selected} onDirty={setDirty} onBusy={setBusy} onSaved={post => { setPosts(items => [post, ...items.filter(item => item.id !== post.id)]); setSelected(post); setDirty(false); }} onReload={() => { if (canLeave()) { setSelected(null); setDirty(false); setLoading(true); setReload(value => value + 1); } }}/>}
    </div>
  </div>;
}

function ArticleEditor({ post, onDirty, onBusy, onSaved, onReload }: { post: BlogPost; onDirty: (dirty: boolean) => void; onBusy: (busy: boolean) => void; onSaved: (post: BlogPost) => void; onReload: () => void }) {
  const [draft, setDraft] = useState<BlogDraft>(post.draft); const [slug, setSlug] = useState(post.slug); const [customSlug, setCustomSlug] = useState(!!post.slug);
  const [preview, setPreview] = useState(false); const [editingCover, setEditingCover] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);
  const [tagText, setTagText] = useState("");
  const tagInputId = useId();
  const tags = draft.tags ?? [];
  // Include the last typed tag even when the writer goes straight to Preview or Save.
  const allTags = tagText.trim() ? articleTags([...tags, tagText]) : tags;
  const locked = post.revision > 0 || post.id.startsWith("seed:");
  function markDirty() { setChanged(true); onDirty(true); }
  function change<K extends keyof BlogDraft>(key: K, value: BlogDraft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    markDirty();
  }
  function addTags(text: string) {
    change("tags", articleTags([...tags, text]));
    setTagText("");
  }
  async function save(action: BlogCommand["action"]) {
    if (busy) return;
    const confirmations = { delete: "Move this article to Trash? It will immediately disappear from the website. You can restore its draft later.", unpublish: "Unpublish this article? It will be removed from the website and kept as a draft." };
    if ((action === "delete" || action === "unpublish") && !window.confirm(confirmations[action])) return;
    setBusy(true); onBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id: post.id, revision: post.revision, slug, ...(["save", "publish"].includes(action) ? { draft: { ...draft, tags: allTags } } : {}) }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "The article could not be saved.");
      onSaved(result.post);
    } catch (error) { setError((error as Error).message); } finally { setBusy(false); onBusy(false); }
  }
  const wordCount = articleWordCount(documentText(draft.body));
  return <section className={styles.composer} tabIndex={-1} aria-label="Article editor" aria-busy={busy}>
    <div className={styles.composerTop}>
    <div className={styles.composerHeading}><div className={styles.editorIdentity}><div className={styles.documentIcon}><FileText size={19}/></div><div><h2>{post.deleted ? "Article in Trash" : post.createdAt ? "Edit article" : "New article"}</h2><span>{status(post)}</span></div></div><span className={styles.saveState} role="status">{busy ? "Saving…" : changed ? "Unsaved changes" : post.updatedAt ? `Saved ${new Date(post.updatedAt).toLocaleString()}` : "Not saved yet"}</span></div>
      {!post.deleted && <div className={styles.publishBar}><div className={styles.actions}><button className="admin-button" disabled={busy} onClick={() => save("save")}><Save size={16}/> Save draft</button><button className="admin-button primary" disabled={busy} onClick={() => save("publish")}><Send size={16}/>{post.published ? "Publish changes" : "Publish article"}</button><button className="admin-button" disabled={busy} aria-pressed={preview} onClick={() => setPreview(value => !value)}>{preview ? <Pencil size={16}/> : <Eye size={16}/>} {preview ? "Continue editing" : "Preview"}</button></div>{post.published && <a className="admin-text-button" href={`/insights/${post.slug}`} target="_blank" rel="noopener noreferrer">View live <ArrowUpRight size={14}/></a>}</div>}
    </div>
    {error && <div className="admin-message error" role="alert">{error}<button type="button" className="admin-text-button" onClick={onReload}>Reload articles</button></div>}
    {post.deleted ? <div className={styles.empty}><Trash2 size={32}/><h3>{draft.title}</h3><p>This article is no longer published. Restore it to continue editing.</p><button className="admin-button" disabled={busy} onClick={() => save("restore")}><Undo2 size={16}/> Restore as draft</button></div> : <>
      <p className={styles.publishHelp}>{post.published ? "Saving a draft keeps the current article live. Publish changes when your edit is ready." : "Drafts are private. Publishing adds this article to the website and sitemap."}</p>
      {preview ? <div className={styles.preview}><span className="eyebrow">{draft.category}</span><h1>{draft.title || "Untitled article"}</h1><p className={styles.excerpt}>{draft.description}</p>{draft.image && <figure><img referrerPolicy="no-referrer" src={draft.image.path} alt={draft.image.alt} loading="lazy" decoding="async"/>{draft.image.caption && <figcaption>{draft.image.caption}</figcaption>}</figure>}{draft.summary && <aside className={styles.previewSummary}>{draft.summary}</aside>}<RichBody body={draft.body}/><ArticleTags tags={allTags} />{draft.citations.length > 0 && <div><h2>Sources & further reading</h2>{draft.citations.map((source, index) => <p key={index}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></p>)}</div>}</div> : <div className={styles.composition}>
        <div className={styles.document}>
          <fieldset disabled={busy} className={styles.fields}>
          <label className={`admin-field ${styles.titleField}`}>Article title<textarea aria-label="Article title" rows={2} className={styles.titleInput} dir="auto" maxLength={180} value={draft.title} placeholder="Give your story a headline" onChange={event => { change("title", event.target.value); if (!locked && !customSlug) setSlug(event.target.value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120)); }}/></label>
          <label className={`admin-field ${styles.excerptField}`}>Excerpt / search description<textarea maxLength={500} rows={2} dir="auto" value={draft.description} placeholder="A short introduction for article cards and search results" onChange={event => change("description", event.target.value)}/></label>
          </fieldset>
        <div className={styles.bodyLabel}><strong>Article body</strong><span>{wordCount.toLocaleString()} words · {Math.max(1, Math.ceil(wordCount / 200))} min read</span></div>
        <BlogRichEditor initial={draft.body} onChange={body => change("body", body)} disabled={busy}/>
        </div>
        <section className={styles.articleSettings} aria-label="Article settings">
          <h3 className={styles.settingsHeading}>Article settings</h3>
          <div className={styles.settingsGrid}>
            <fieldset disabled={busy} className={styles.fields}>
          <div className={styles.metaGrid}><label className="admin-field">URL slug<input aria-label="URL slug" disabled={locked} maxLength={120} value={slug} placeholder="messi-ronaldo-latest-analysis" onChange={event => { setCustomSlug(true); setSlug(event.target.value); markDirty(); }}/><small className="admin-help">{`/insights/${slug || "your-article"}`}{locked ? " · URL fixed after first save" : " · lowercase letters, numbers and hyphens"}</small></label><label className="admin-field">Category<input maxLength={80} value={draft.category} dir="auto" onChange={event => change("category", event.target.value)}/></label></div>
              <div className={`admin-field ${styles.tagField}`}>
                <label htmlFor={tagInputId}>Tags</label>
                <div className={styles.tagInput}>
                  <input id={tagInputId} value={tagText} placeholder="e.g. Champions League" aria-describedby={`${tagInputId}-help`}
                    onChange={event => {
                      const value = event.target.value;
                      if (value.includes(",")) addTags(value);
                      else { setTagText(value); markDirty(); }
                    }}
                    onKeyDown={event => {
                      if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        if (tagText.trim()) addTags(tagText);
                      }
                    }} />
                  <button type="button" className="admin-button" aria-label="Add tag" disabled={!tagText.trim()} onClick={() => addTags(tagText)}>
                    <Plus size={15} aria-hidden="true" />Add
                  </button>
                </div>
                <small id={`${tagInputId}-help`} className="admin-help">Press Enter or separate tags with commas.</small>
                <ArticleTags tags={tags} onRemove={tag => change("tags", tags.filter(item => item !== tag))} />
              </div>
          <label className="admin-field">At a glance (optional)<textarea maxLength={2000} rows={2} dir="auto" value={draft.summary} onChange={event => change("summary", event.target.value)} placeholder="A concise answer or takeaway"/></label>
            </fieldset>
            {editingCover ? <ImageLinkForm
              cover
              initial={draft.image}
              disabled={busy}
              onCancel={() => setEditingCover(false)}
              onInsert={image => { change("image", image); setEditingCover(false); }}
            /> : <fieldset disabled={busy} className={styles.fields}>
              <div className={styles.cover}>
                <strong>Cover image</strong>
                {draft.image ? <>
                  <div className={styles.coverPreview}><img referrerPolicy="no-referrer" src={draft.image.path} alt={draft.image.alt} loading="lazy" decoding="async" /></div>
                  <label className="admin-field">Cover image alt text<input required maxLength={500} value={draft.image.alt} onChange={event => change("image", { ...draft.image!, alt: event.target.value })} /></label>
                  <label className="admin-field">Cover image caption / credit<input maxLength={500} value={draft.image.caption ?? ""} onChange={event => change("image", { ...draft.image!, caption: event.target.value })} /></label>
                  <button className="admin-text-button" onClick={() => change("image", null)}>Remove cover</button>
                </> : <p className="admin-help">Choose a library image or paste a link for the article and its sharing preview.</p>}
                <button className="admin-button" onClick={() => setEditingCover(true)}><ImagePlus size={16}/>{draft.image ? "Replace cover image" : "Add cover image"}</button>
              </div>
            </fieldset>}
          </div>
        <fieldset disabled={busy} className={styles.sources}><legend>Sources & further reading</legend><p className="admin-help">Keep reference links with the article for review.</p>{draft.citations.map((source, index) => <div className={styles.sourceRow} key={index}><label className="admin-field">Source title<input value={source.title} maxLength={200} onChange={event => change("citations", draft.citations.map((item, position) => position === index ? { ...item, title: event.target.value } : item))}/></label><label className="admin-field">Source URL<input type="url" maxLength={2000} value={source.url} placeholder="https://…" onChange={event => change("citations", draft.citations.map((item, position) => position === index ? { ...item, url: event.target.value } : item))}/></label><button className="admin-button" aria-label={`Remove source ${index + 1}`} onClick={() => change("citations", draft.citations.filter((_, position) => position !== index))}><Trash2 size={15}/></button></div>)}<button className="admin-button" disabled={draft.citations.length >= 100} onClick={() => change("citations", [...draft.citations, { title: "", url: "" }])}><Plus size={15}/> Add source</button></fieldset>
        </section>
      </div>}
      <div className={styles.dangerZone}>{post.published && <button className="admin-button" disabled={busy || changed} onClick={() => save("unpublish")}>Unpublish article</button>}{(post.createdAt || post.id.startsWith("seed:")) && <button className="admin-button" disabled={busy || changed} onClick={() => save("delete")}><Trash2 size={15}/> Move to Trash</button>}{changed && post.createdAt && <span className="admin-help">Save changes before unpublishing or deleting.</span>}</div>
    </>}
  </section>;
}
