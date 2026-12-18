/** Starts one library's child process and waits for its response. */
import { fork } from "node:child_process";
import { resolve } from "node:path";

import type { ChildRequest, ChildResponse } from "#protocol";
import { REQUEST_ARGUMENT_PREFIX } from "#protocol";
import type { LibraryConfig } from "#suite";

/**
 * Extra process settings a caller layers over a library's own, as `ab` does for its base side.
 *
 * @since 0.0.0
 */
export interface SpawnOverrides {
  readonly execArgv?: ReadonlyArray<string> | undefined;
  /** Arguments after the request. */
  readonly args?: ReadonlyArray<string> | undefined;
}

/**
 * Runs `library`'s child entry with `request` and resolves with its response.
 *
 * @remarks The child always gets `--expose-gc`, so it can collect between scenarios. Its stdout and stderr pass
 * through, so a scenario's own logging stays visible.
 *
 * @throws Error when the child exits without responding.
 *
 * @since 0.0.0
 */
export function runChildProcess(
  suiteDirectory: string,
  library: LibraryConfig,
  request: ChildRequest,
  overrides: SpawnOverrides = {},
): Promise<ChildResponse> {
  return new Promise((resolvePromise, reject) => {
    const child = fork(
      resolve(suiteDirectory, library.entry),
      [`${REQUEST_ARGUMENT_PREFIX}${JSON.stringify(request)}`, ...(overrides.args ?? [])],
      {
        cwd: suiteDirectory,
        execArgv: ["--expose-gc", ...(library.execArgv ?? []), ...(overrides.execArgv ?? [])],
        env: { ...process.env, ...library.env },
        stdio: ["ignore", "inherit", "inherit", "ipc"],
      },
    );
    let response: ChildResponse | undefined;
    child.on("message", (message) => {
      response = message as ChildResponse;
    });
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (response !== undefined) {
        resolvePromise(response);
        return;
      }
      const outcome = signal === null ? `exit ${String(code)}` : `signal ${signal}`;
      reject(new Error(`${library.name}'s child ended without a response (${outcome})`));
    });
  });
}
