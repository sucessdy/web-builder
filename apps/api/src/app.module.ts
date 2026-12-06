import { Module } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import { mkdirSync } from "node:fs";
import { ASSET_STORAGE } from "./assets/asset-storage.js";
import { LocalAssetStorage } from "./assets/local-asset-storage.service.js";
import { uploadRoot } from "./config/api-paths.js";
import { AiController } from "./ai.controller.js";
import { AssetsController } from "./assets.controller.js";
import { PagesController } from "./pages.controller.js";

mkdirSync(uploadRoot, { recursive: true });

@Module({
  imports: [ServeStaticModule.forRoot({ rootPath: uploadRoot, serveRoot: "/uploads" })],
  controllers: [PagesController, AssetsController, AiController],
  providers: [{ provide: ASSET_STORAGE, useClass: LocalAssetStorage }],
})
export class AppModule {}
