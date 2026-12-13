import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import sharp from "sharp";
import { cloudinaryLibrary, isLibraryImage } from "../src/lib/blog/cloudinary";

const env = { CLOUDINARY_CLOUD_NAME: "example", CLOUDINARY_API_KEY: "test-key", CLOUDINARY_API_SECRET: "test-secret" };
const base = "https://res.cloudinary.com/example/image/upload/";
const id = `the-rivalry/stadium-${randomUUID()}`;
function resource(public_id: string) {
  return { public_id, secure_url: `${base}v1/${public_id}.webp`, created_at: "2026-01-01T00:00:00Z", width: 2000, height: 1000, bytes: 10000 };
}
const signature = (message: string) => createHash("sha256").update(message + env.CLOUDINARY_API_SECRET).digest("hex");

test("the media library requires private configuration and lists only its own images", async () => {
  assert.throws(() => cloudinaryLibrary({}), /Connect Cloudinary/);
  const library = cloudinaryLibrary(env, async (url, init) => {
    const request = new URL(String(url));
    assert.equal(request.origin, "https://api.cloudinary.com");
    assert.equal(request.pathname, "/v1_1/example/resources/image/upload");
    assert.equal(request.searchParams.get("prefix"), "the-rivalry/");
    assert.equal(request.searchParams.get("next_cursor"), "token+/=");
    assert.equal(request.searchParams.has("api_key"), false);
    assert.equal(init?.cache, "no-store");
    assert.equal(init?.redirect, "error");
    assert.equal(new Headers(init?.headers).get("authorization"), `Basic ${Buffer.from("test-key:test-secret").toString("base64")}`);
    return Response.json({ resources: [resource(id), resource("unrelated/image"), resource("the-rivalry/other")], next_cursor: "next" });
  });
  const page = await library.list("token+/=");
  assert.equal(page.next, "next");
  assert.deepEqual(page.images.map(image => image.name), ["stadium"]);
  assert.equal(page.images[0].url, resource(id).secure_url);
  assert.equal(page.images[0].thumbnail, `${base}c_limit,w_480,h_360,q_auto/v1/${id}.webp`);
  assert.ok(!JSON.stringify(page).includes(env.CLOUDINARY_API_SECRET));
});

test("uploads validate the file, resize it and sign only the intended Cloudinary parameters", async () => {
  let calls = 0;
  const library = cloudinaryLibrary(env, async (url, init) => {
    calls++;
    assert.equal(String(url), "https://api.cloudinary.com/v1_1/example/image/upload");
    assert.equal(init?.method, "POST");
    const body = init.body as FormData;
    const publicId = String(body.get("public_id"));
    assert.ok(isLibraryImage(publicId));
    assert.match(publicId, /^the-rivalry\/messi-ronaldo-/);
    assert.equal(body.get("asset_folder"), "the-rivalry");
    assert.equal(body.get("overwrite"), "false");
    assert.equal(body.get("api_key"), "test-key");
    assert.equal(body.has("api_secret"), false);
    assert.equal(body.get("signature"), signature(`asset_folder=the-rivalry&overwrite=false&public_id=${publicId}&timestamp=${body.get("timestamp")}`));
    const file = body.get("file") as File;
    assert.equal(file.type, "image/webp");
    const image = await sharp(Buffer.from(await file.arrayBuffer())).metadata();
    assert.equal(image.format, "webp");
    assert.equal(image.width, 2000);
    assert.equal(image.height, 1000);
    assert.equal(image.exif, undefined);
    return Response.json(resource(publicId));
  });
  await assert.rejects(library.upload(Buffer.from("invalid"), "a.jpg"), /Choose a valid/);
  await assert.rejects(library.upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>'), "fake.png"), /Choose a valid/);
  assert.equal(calls, 0);
  const source = await sharp({ create: { width: 2100, height: 1050, channels: 3, background: "#005153" } }).withMetadata().png().toBuffer();
  const image = await library.upload(source, "../Messi & Ronaldo.png");
  assert.equal(image.name, "messi ronaldo");
  assert.equal(calls, 1);
});

test("deletion rejects unrelated IDs and requires confirmation with CDN invalidation", async () => {
  let calls = 0;
  const library = cloudinaryLibrary(env, async (url, init) => {
    calls++;
    assert.equal(String(url), "https://api.cloudinary.com/v1_1/example/image/destroy");
    assert.equal(init?.method, "POST");
    const body = init.body as URLSearchParams;
    assert.equal(body.get("public_id"), id);
    assert.equal(body.get("invalidate"), "true");
    assert.equal(body.get("signature"), signature(`invalidate=true&public_id=${id}&timestamp=${body.get("timestamp")}`));
    return Response.json({ result: ["ok", "not found", "error"][calls - 1] });
  });
  for (const invalid of ["", "logo", "the-rivalry/old-image", "other/" + id, id + ".webp", id + "/../x"]) {
    await assert.rejects(library.destroy(invalid), /Choose an image uploaded through this library/);
  }
  assert.equal(calls, 0);
  await library.destroy(id);
  await library.destroy(id);
  await assert.rejects(library.destroy(id), /did not confirm deletion/);
});

test("provider failure details and unexpected image locations stay out of the client response", async () => {
  for (const [status, message] of [[403, /denied access/], [429, /limiting requests/], [502, /could not complete/]] as const) {
    const library = cloudinaryLibrary(env, async () => Response.json({ error: env.CLOUDINARY_API_SECRET }, { status }));
    await assert.rejects(library.list(), (err: Error) => message.test(err.message) && !err.message.includes(env.CLOUDINARY_API_SECRET));
  }
  const library = cloudinaryLibrary(env, async () => Response.json({ resources: [{ ...resource(id), secure_url: "https://example.test/image.webp" }] }));
  await assert.rejects(library.list(), /unexpected image/);
});
