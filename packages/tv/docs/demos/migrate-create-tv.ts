import { createTV } from "@codefast/tv";

// createTV returns an object sharing the global options: destructure it.
export const { tv, cn } = createTV({ twMerge: false });
