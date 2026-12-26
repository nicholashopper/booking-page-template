import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: { alias: { "@/booking.config": at("./booking.config.ts"), "@": at("./src"), "server-only": at("./src/lib/empty.ts") } },
});
