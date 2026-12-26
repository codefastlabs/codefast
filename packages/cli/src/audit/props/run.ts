import { fileScan, findingsIn } from "#audit/domain/findings";
import type { AuditContext, AuditScan } from "#audit/domain/types";
import { findContestedProps, judgeContestedProp } from "#audit/props/domain/contested-prop";
import { findPropsIntersections, judgePropsIntersection } from "#audit/props/domain/props-intersection";
import type { PropsTypeProbe } from "#audit/props/type-probe";
import { createPropsTypeProbe } from "#audit/props/type-probe";
import { AppError, messageFrom } from "#core/errors";
import { relativePosixPath } from "#core/path";
import type { Finding } from "#core/report";
import type { Result } from "#core/result";
import { err, ok } from "#core/result";
import { walkTsxFiles } from "#core/workspace/typescript-walk";

/**
 * Scans the target for props types joined with `&` that an interface could express, and for handlers and refs that a
 * component and its caller cannot both keep.
 *
 * @remarks The type server starts only once a file holds a candidate, so a tree without one never spawns it.
 *
 * @since 0.15.0
 */
export async function runPropsAudit(
  { fs, workspace, target }: AuditContext,
  createProbe: () => Promise<Result<PropsTypeProbe, AppError>> = createPropsTypeProbe,
): Promise<Result<AuditScan, AppError>> {
  let probe: PropsTypeProbe | undefined;
  try {
    const files = walkTsxFiles(target.path, fs);
    const findings: Array<Finding> = [];
    for (const filePath of files) {
      const sourceText = fs.readFileSync(filePath, "utf8");
      const intersections = findPropsIntersections(filePath, sourceText);
      const contestedProps = findContestedProps(filePath, sourceText);
      if (intersections.length === 0 && contestedProps.length === 0) {
        continue;
      }
      if (probe === undefined) {
        const created = await createProbe();
        if (!created.ok) {
          return created;
        }
        probe = created.value;
      }
      const types = probe.forFile(filePath);
      const detections = [
        ...intersections.map((intersection) => judgePropsIntersection(intersection, types.kindsOf(intersection.parts))),
        ...contestedProps.map((prop) => judgeContestedProp(prop, types.canHold(prop.spread, prop.name))),
      ].filter((detection) => detection !== undefined);
      findings.push(...findingsIn(relativePosixPath(workspace.rootDir, filePath), detections));
    }
    return ok(fileScan(findings, files.length));
  } catch (caughtError: unknown) {
    return err(new AppError("INFRA_FAILURE", messageFrom(caughtError), caughtError));
  } finally {
    probe?.dispose();
  }
}
