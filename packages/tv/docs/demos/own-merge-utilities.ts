import { extendTailwindMerge } from "cn/config";

export const twMerge = extendTailwindMerge({
  extend: {
    classGroups: { surface: ["surface-flat", "surface-raised"] },
  },
});
