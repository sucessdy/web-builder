export const ASSET_STORAGE = Symbol("ASSET_STORAGE");

export type ImageUpload = {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
};

export type StoredAsset = {
  name: string;
  mimeType: string;
  size: number;
  url: string;
};

/**
 * Storage boundary for uploaded images.
 * Add a different implementation here when the app needs remote storage.
 */
export interface AssetStorage {
  upload(image: ImageUpload): Promise<StoredAsset>;
}
