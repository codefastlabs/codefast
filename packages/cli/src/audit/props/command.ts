import type { Audit } from "#audit/domain/types";
import { runPropsAudit } from "#audit/props/run";

/**
 * The `audit:props` audit: props types joined with `&` that an interface could express, and handlers and refs that a
 * component and its caller cannot both keep, judged by the type server.
 *
 * @since 0.16.0
 */
export const propsAudit: Audit = {
  name: "props",
  configKey: "props",
  description:
    "Report props types joined with & that an interface could express, and a handler or ref lost beside a spread of the props, judged by the type checker",
  scan: (context) => runPropsAudit(context),
};
