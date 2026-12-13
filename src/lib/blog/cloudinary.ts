import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { AdminError } from "../admin/model";
import type { LibraryImage, MediaPage } from "./media";

const folder = "the-rivalry";
const ownedId = /^the-rivalry\/[a-z0-9-]{1,72}-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export function isLibraryImage(id: string) {
  return ownedId.test(id);
}

type Resource = {
  public_id: string; secure_url: string; created_at: string;
  bytes: number; width: number; height: number;
};
type ResponseData = { resources?: Resource[]; next_cursor?: string; result?: string };

function toImage(resource: Resource, cloud: string): LibraryImage {
  const { public_id: id, secure_url: url, bytes, width, height, created_at: created } = resource;
  const base = `https://res.cloudinary.com/${cloud}/image/upload/`;
  if (!isLibraryImage(id) || !url?.startsWith(base) || !url.endsWith(`/${id}.webp`)) {
    throw new AdminError("Cloudinary returned an unexpected image. Refresh the library.", 502);
  }
  return {
    id, url, bytes, width, height, created,
    thumbnail: url.replace(base, `${base}c_limit,w_480,h_360,q_auto/`),
    name: id.slice(folder.length + 1, -37).replaceAll("-", " "),
  };
}

// Use the authenticated Cloudinary API only on the server. Never pass through
// provider responses or authorization headers to the browser.
export function cloudinaryLibrary(env: Record<string, string | undefined>, send: typeof fetch = fetch) {
  const cloud = env.CLOUDINARY_CLOUD_NAME?.trim();
  const key = env.CLOUDINARY_API_KEY?.trim();
  const secret = env.CLOUDINARY_API_SECRET?.trim();
  if (!cloud || !/^[a-z0-9_-]+$/i.test(cloud) || !key || !secret) {
    throw new AdminError("Connect Cloudinary in the server settings to use the media library. Direct image links still work.", 503);
  }
  const root = `https://api.cloudinary.com/v1_1/${cloud}`;
  async function request(path: string, init: RequestInit): Promise<ResponseData> {
    const response = await send(root + path, { ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30_000) })
      .catch(() => { throw new AdminError("Cloudinary could not be reached. Refresh the library and try again.", 502); });
    if (response.status === 401 || response.status === 403) throw new AdminError("Cloudinary denied access. Check the library key and folder permissions.", 502);
    if (response.status === 420 || response.status === 429) throw new AdminError("Cloudinary is limiting requests. Try again later.", 429);
    if (!response.ok) throw new AdminError("Cloudinary could not complete this request. Please try again.", 502);
    return response.json();
  }
  function signed(fields: Record<string, string>) {
    const params: Record<string, string> = { ...fields, timestamp: String(Math.floor(Date.now() / 1000)) };
    const message = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&");
    const signature = createHash("sha256").update(message + secret).digest("hex");
    return { ...params, api_key: key!, signature };
  }

  return {
    async list(cursor?: string): Promise<MediaPage> {
      const query = new URLSearchParams({ prefix: `${folder}/`, max_results: "100" });
      if (cursor) query.set("next_cursor", cursor);
      const result = await request(`/resources/image/upload?${query}`, {
        headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` },
      });
      if (!Array.isArray(result.resources)) throw new AdminError("Cloudinary did not return a list of images.", 502);
      return {
        images: result.resources.filter(item => isLibraryImage(item.public_id)).map(item => toImage(item, cloud)),
        next: result.next_cursor,
      };
    },

    async upload(input: Buffer, name: string): Promise<LibraryImage> {
      const slug = name.replace(/\.[^.]+$/, "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").slice(0, 72).replace(/^-|-$/g, "") || "image";
      const id = `${folder}/${slug}-${randomUUID()}`;
      let bytes: Buffer;
      try {
        const image = sharp(input, { limitInputPixels: 40_000_000, animated: false });
        if (!["jpeg", "png", "webp", "heif", "avif"].includes((await image.metadata()).format ?? "")) throw new Error();
        bytes = await image.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
      } catch {
        throw new AdminError("Choose a valid JPEG, PNG, WebP or AVIF image up to 40 megapixels.", 422);
      }
      const body = new FormData();
      const params = signed({ public_id: id, asset_folder: folder, overwrite: "false" });
      for (const [field, value] of Object.entries(params)) body.set(field, value);
      body.set("file", new Blob([new Uint8Array(bytes)], { type: "image/webp" }), `${slug}.webp`);
      const result = await request("/image/upload", { method: "POST", body }) as Resource;
      if (result.public_id !== id) throw new AdminError("Cloudinary did not confirm this upload. Refresh the library.", 502);
      return toImage(result, cloud);
    },

    async destroy(id: string) {
      if (!isLibraryImage(id)) throw new AdminError("Choose an image uploaded through this library.");
      const body = new URLSearchParams(signed({ public_id: id, invalidate: "true" }));
      const { result } = await request("/image/destroy", { method: "POST", body });
      if (result !== "ok" && result !== "not found") throw new AdminError("Cloudinary did not confirm deletion. Refresh and try again.", 502);
    },
  };
}
