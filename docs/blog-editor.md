# Blog publishing

Open **Admin → Blog editor** (`/admin/blog`) and sign in with the existing admin password.

1. Select **New article** or an existing article.
2. Add a title and excerpt, then write in the visual editor. Article settings appear on the right on wide screens and below the editor on small screens. Set the URL slug, category and optional summary there. Use **Tags** to add topics with Enter, **Add** or a comma-separated list. Select the × beside a tag to remove it. Tags appear on published articles and in sharing metadata. You can search for tags in the admin article library.
3. Select **Add cover image** for the article and sharing preview or **Insert image** in the toolbar for an inline image. Paste a direct, public HTTPS image URL, check the preview and add descriptive alt text. Captions and photo credits are optional. Choose **Use cover image** or **Add image**. To change an image, select it in the editor or choose **Replace cover image**.
4. **Preview** shows the current draft. **Save draft** saves privately; an existing published version remains live.
5. **Publish article / Publish changes** updates the public article, reading-room cards, site search, related reading and sitemaps.
6. **Unpublish article** removes the public version and keeps the draft. **Move to Trash** removes it from the website; **Restore as draft** recovers its saved content without publishing it.

The editor publishes English articles. Older translations are retained in the database. The URL is fixed after the first save to preserve links.

The original articles remain available until an administrator changes them. Editing an original article creates a database override. Imported drafts preserve sections, tables, references and existing calculator presets. Deleting one keeps a tombstone so it cannot reappear from the original code.

## Storage and access

Production uses the existing PostgreSQL `DATABASE_URL`. Local development uses the existing SQLite admin database. The `blog_posts` and `blog_media` tables are created automatically by the existing database initialization; no new storage service or credentials are required. The SQLite-to-Postgres migration includes articles and image bytes.

Each post stores a draft, separate published snapshot and revision. Atomic revision checks reject competing saves instead of overwriting an editor's work. Saving or publishing updates the post in one database operation. Trash keeps a recoverable draft. New images are stored as URLs. The editor, previews and published pages load them directly from the image host. Use a stable link that works without a login, allows embedding and has no expiring access token. The host receives image requests during editing and when someone reads the published article. Removing the article has no effect on the original file.

Previously uploaded images remain in `blog_media`. The site serves them publicly only while referenced by a published article. Draft and unused images require an admin session.

The editor uses Tiptap and stores validated JSON, not arbitrary HTML. Public pages render a restricted set of React elements. Admin reads and writes require the existing session; writes also enforce the existing same-origin check. Article requests have a 750 KB limit. Admin responses are private and excluded from indexing. The application server does not fetch linked images.

## Verification

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
- `npm run test:admin -- tests/admin-e2e/blog.spec.ts` covers desktop, mobile Chromium and mobile Safari using isolated synthetic content.
- The admin test script builds for its local HTTP origin first, so Safari can use the test session cookie. Build again with the production site URL before deploying a prebuilt artifact.
- `TEST_DATABASE_URL=postgres://…/rivalry_test_… npm test` also checks PostgreSQL persistence, images and concurrent writes. Never point tests at the production database.
