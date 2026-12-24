import { tv } from "@codefast/tv";

import { button } from "./button";

export const rowButton = tv({ ...button.config, base: "flex w-full text-start" });
