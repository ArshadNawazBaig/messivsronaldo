import { checkOrigin, requireAdmin } from "@/lib/admin/auth";
import { AdminError } from "@/lib/admin/model";
import { cloudinaryLibrary, isLibraryImage } from "@/lib/blog/cloudinary";
import { blogFailure, limitedBody, privateHeaders } from "@/lib/blog/http";
import { mediaLimit, mediaTypes } from "@/lib/blog/media";
import { documentImages } from "@/lib/blog/model";
import { readPosts } from "@/lib/blog/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const cursor = new URL(request.url).searchParams.get("cursor") || undefined;
    if (cursor && cursor.length > 1024) throw new AdminError("Invalid library page.");
    const page = await cloudinaryLibrary(process.env).list(cursor);
    return Response.json(page, { headers: privateHeaders });
  } catch (error) { return blogFailure(error); }
}

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    await requireAdmin();
    if (!mediaTypes.includes(request.headers.get("content-type") ?? "")) {
      throw new AdminError("Choose a JPEG, PNG, WebP or AVIF image.", 415);
    }
    const name = new URL(request.url).searchParams.get("name") ?? "image";
    const library = cloudinaryLibrary(process.env);
    const image = await library.upload(await limitedBody(request, mediaLimit), name);
    return Response.json({ image }, { status: 201, headers: privateHeaders });
  } catch (error) { return blogFailure(error); }
}

export async function DELETE(request: Request) {
  try {
    checkOrigin(request);
    await requireAdmin();
    const id = new URL(request.url).searchParams.get("id") ?? "";
    if (!isLibraryImage(id)) throw new AdminError("Choose an image uploaded through this library.");
    const uses = (path?: string) => path?.includes(`/${id}.`);
    const posts = await readPosts();
    const referenced = posts.filter(post => !post.deleted && [post.draft, post.published].some(article =>
      uses(article?.image?.path) || (article?.body && documentImages(article.body).some(uses))
    ));
    if (referenced.length) {
      const titles = referenced.slice(0, 3).map(post => post.draft.title || post.slug).join(", ");
      throw new AdminError(`This image is still in use by ${titles}${referenced.length > 3 ? " and other articles" : ""}. Remove it from saved drafts and published versions before deleting it.`, 409);
    }
    await cloudinaryLibrary(process.env).destroy(id);
    return Response.json({ deleted: true }, { headers: privateHeaders });
  } catch (error) { return blogFailure(error); }
}
