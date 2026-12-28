/** What the command calls in a page. The server sends these modules without their types. */

export { axeFaults, contrastFaults } from "#in-page/axe";
export { dropFocus, toTop } from "#in-page/dom";
export { boxFaults, focusFaults } from "#in-page/focus";
export {
  farthestTarget,
  lastTargetIn,
  misplacedMark,
  missedTarget,
  outlineName,
  outlinePastWindow,
} from "#in-page/links";
export { demosStart, pageStarts } from "#in-page/react";
export { structureFaults } from "#in-page/structure";
export { movingChoices, sidewaysScroll, wideCards } from "#in-page/width";
