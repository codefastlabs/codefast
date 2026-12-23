import type { JSX, ReactNode } from "react";
import { Fragment } from "react";

const CODE = "self-start rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]";

interface Moment {
  /** Each command line, its words kept whole and wrapped only between them. */
  readonly commands: ReadonlyArray<ReadonlyArray<string>>;
  readonly description: ReactNode;
  readonly when: string;
}

const MOMENTS: ReadonlyArray<Moment> = [
  {
    commands: [["codefast audit"], ["codefast exports:generate", "--check"]],
    description: "CI runs every audit, and fails when a package's exports map no longer matches its build.",
    when: "Every push",
  },
  {
    commands: [["changeset version &&", "codefast since:stamp"]],
    description: (
      <>
        New public APIs get their <code className={CODE}>@since</code> tag from the version they first ship in.
      </>
    ),
    when: "At version",
  },
  {
    commands: [["codefast publish:prepare"]],
    description: (
      <>
        On a clean CI checkout, right before <code className={CODE}>changeset publish</code>, the development surface is
        stripped from each package.
      </>
    ),
    when: "At publish",
  },
];

/**
 * Where each command runs in the repository that built it, one row per moment: when, the command lines, and why.
 */
export default function MonorepoMoments(): JSX.Element {
  return (
    <ol className="m-0 flex max-w-[720px] list-none flex-col p-0">
      {MOMENTS.map((moment, index) => (
        <li
          className={`grid grid-cols-[112px_minmax(0,1fr)] gap-x-4 gap-y-1 border-t border-border py-4 text-sm max-[390px]:grid-cols-1 ${index === MOMENTS.length - 1 ? "border-b" : ""}`}
          key={moment.when}
        >
          <span className="text-sm font-medium">{moment.when}</span>
          <span className="flex flex-col gap-1">
            {moment.commands.map((words) => (
              <code className={CODE} key={words.join(" ")}>
                {words.map((word, at) => (
                  <Fragment key={word}>
                    {at === 0 ? "" : " "}
                    <span className="whitespace-nowrap">{word}</span>
                  </Fragment>
                ))}
              </code>
            ))}
            <span className="text-sm text-muted-foreground">{moment.description}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
