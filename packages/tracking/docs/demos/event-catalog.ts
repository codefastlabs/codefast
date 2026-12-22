import { defineEventCatalog } from "@codefast/tracking";
import * as z from "zod/mini";

export const catalog = defineEventCatalog({
  copy_code: { schema: z.object({ name: z.string() }) },
});
