import {
  BadRequestException,
  Controller,
  Inject,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import {
  ASSET_STORAGE,
  type AssetStorage,
} from "./assets/asset-storage.js";

const maxImageSizeBytes = 10 * 1024 * 1024;
const supportedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

@Controller("assets")
export class AssetsController {
  constructor(
    @Inject(ASSET_STORAGE) private readonly assetStorage: AssetStorage,
  ) {}

  @Post("upload")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: memoryStorage(),
      limits: { fileSize: maxImageSizeBytes },
      fileFilter: (_request, file, callback) => {
        if (!supportedImageTypes.has(file.mimetype)) {
          return callback(
            new BadRequestException(
              "Upload a PNG, JPEG, WebP, GIF, or SVG image.",
            ),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException("Choose an image to upload.");

    return this.assetStorage.upload({
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
    });
  }
}
