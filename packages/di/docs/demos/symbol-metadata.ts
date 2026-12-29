/**
 * What an app compiled with `tsc` runs first on a runtime without `Symbol.metadata`.
 */
// #region install
(Symbol as { metadata?: symbol }).metadata ??= Symbol.for("Symbol.metadata");
// #endregion

export {};
