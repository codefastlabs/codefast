// #region built-in
// TestBed uses the built-in spy, defaultMockFactory.
import { TestBed } from "@codefast/di-testing";
// #endregion
// #region vitest
import { createTestBed } from "@codefast/di-testing";
import { vi } from "vitest";

const VitestTestBed = createTestBed({ mockFactory: () => vi.fn() });
// #endregion

export { TestBed, VitestTestBed };
