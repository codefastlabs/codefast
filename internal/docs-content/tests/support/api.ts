import type { ApiComment } from "@internal/docs-api/model";

/** The comment of an export or a member that has none. */
export const NO_COMMENT: ApiComment = { examples: [], params: [], see: [], summary: [], throws: [], typeParams: [] };
