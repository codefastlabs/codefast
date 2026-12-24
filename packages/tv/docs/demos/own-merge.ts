import { createTV } from "@codefast/tv";
import { extendTailwindMerge } from "cn/config";

export const { cn, tv } = createTV({
  twMerge: extendTailwindMerge({
    extend: {
      theme: { text: ["huge"], radius: ["card"] },
    },
  }),
});
