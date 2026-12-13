export const mediaLimit = 8 * 1024 * 1024;
export const mediaTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export type LibraryImage = {
  id: string;
  url: string;
  thumbnail: string;
  name: string;
  width: number;
  height: number;
  bytes: number;
  created: string;
};
export type MediaPage = { images: LibraryImage[]; next?: string };
