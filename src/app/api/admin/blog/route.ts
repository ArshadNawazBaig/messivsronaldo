import { revalidateArticles } from "@/lib/public-cache";
import { commandSchema } from "@/lib/blog/model";
import { checkOrigin, requireAdmin } from "@/lib/admin/auth";
import { AdminError } from "@/lib/admin/model";
import { blogWriteMetadata, readAdminPosts, writePost } from "@/lib/blog/store";
import { blogFailure, limitedBody, privateHeaders } from "@/lib/blog/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const locale = new URL(request.url).searchParams.get("locale") ?? "en";
    if (locale !== "en") throw new AdminError("Only English articles are available.");

    return Response.json({ posts: await readAdminPosts() }, { headers: privateHeaders });
  } catch (error) { return blogFailure(error); }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request); await requireAdmin();
    let input: unknown;
    try { input = JSON.parse((await limitedBody(request, 750_000)).toString("utf8")); } catch (error) { if (error instanceof AdminError) throw error; throw new AdminError("Invalid article request."); }
    const command = commandSchema.parse(input);
    const post = await writePost(command);
    if (["publish", "unpublish", "delete"].includes(command.action) || (command.action === "save" && post?.[blogWriteMetadata]?.slugChanged)) revalidateArticles();
    return Response.json(post ? { post } : { deleted: true }, { headers: privateHeaders });
  } catch (error) { return blogFailure(error); }
}
