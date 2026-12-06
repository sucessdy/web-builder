import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Resolve local storage beside the API package, regardless of the shell's cwd.
const apiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export const uploadRoot = resolve(apiRoot, process.env.UPLOAD_DIR ?? "./uploads");
export const dataRoot = resolve(apiRoot, process.env.DATA_DIR ?? "./data");
