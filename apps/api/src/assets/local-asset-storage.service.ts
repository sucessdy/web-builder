import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { AssetStorage, ImageUpload, StoredAsset } from "./asset-storage.js";

export const uploadRoot = resolve(process.env.UPLOAD_DIR ?? "./uploads");

const extensionByMimeType: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

@Injectable()
export class LocalAssetStorage implements AssetStorage {
  async upload(image: ImageUpload): Promise<StoredAsset> {
    const extension = extensionByMimeType[image.mimeType] ?? ".img";
    const fileName = `${randomUUID()}${extension}`;

    await mkdir(uploadRoot, { recursive: true });
    await writeFile(resolve(uploadRoot, fileName), image.buffer);

    const origin = (
      process.env.PUBLIC_API_ORIGIN ??
      `http://localhost:${process.env.PORT ?? 3000}`
    ).replace(/\/$/, "");

    return {
      name: image.originalName,
      mimeType: image.mimeType,
      size: image.buffer.byteLength,
      url: `${origin}/uploads/${fileName}`,
    };
  }
}
