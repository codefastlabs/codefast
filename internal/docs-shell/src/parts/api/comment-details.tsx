import type { ApiBlock, ApiComment, ApiNamed } from "@internal/docs-api/model";
import type { JSX, ReactNode } from "react";

import { ApiBlocks, ApiReference } from "#parts/api/api-blocks";
import { INLINE_CODE_CLASS } from "#parts/code/code-styles";

/**
 * Props for the parts of a comment.
 *
 * @since 0.0.0
 */
export interface CommentPartProps {
  readonly comment: ApiComment;
  /** The property the comment is on, which each label names, for one that stands apart from its row. */
  readonly property?: string | undefined;
}

/** A part of a comment, set apart from the description by a rule and a label. */
function Labelled({
  children,
  label,
  property,
}: {
  readonly children: ReactNode;
  readonly label: string;
  readonly property: string | undefined;
}): JSX.Element {
  return (
    <div className="flex flex-col gap-1 border-s-2 border-border ps-3 text-sm">
      <span className="text-xs font-medium text-muted-foreground">
        {property === undefined ? (
          label
        ) : (
          <>
            <code className="font-mono">{property}</code> {label.toLowerCase()}
          </>
        )}
      </span>
      {children}
    </div>
  );
}

/** Names with what the comment says of each, on the line of its name. */
function NamedList({
  items,
  label,
  linked = false,
  property,
}: {
  readonly items: ReadonlyArray<ApiNamed>;
  readonly label: string;
  /** Whether the names may be exports, each of which links to its section. */
  readonly linked?: boolean | undefined;
  readonly property: string | undefined;
}): JSX.Element | null {
  return items.length === 0 ? null : (
    <Labelled label={label} property={property}>
      <dl className="flex flex-col gap-1">
        {items.map(({ content, name }, index) => (
          <div key={index}>
            {name === undefined ? (
              <dt className="sr-only">An error</dt>
            ) : (
              <dt className="inline">
                {linked ? <ApiReference name={name} /> : <code className={INLINE_CODE_CLASS}>{name}</code>}
              </dt>
            )}{" "}
            <dd className="inline [&>*+*]:mt-1 [&>p:first-child]:inline">
              <ApiBlocks blocks={content} />
            </dd>
          </div>
        ))}
      </dl>
    </Labelled>
  );
}

function LabelledBlocks({
  blocks,
  label,
  property,
}: {
  readonly blocks: ReadonlyArray<ApiBlock> | undefined;
  readonly label: string;
  readonly property: string | undefined;
}): JSX.Element | null {
  return blocks === undefined ? null : (
    <Labelled label={label} property={property}>
      <ApiBlocks blocks={blocks} />
    </Labelled>
  );
}

/**
 * Why not to use what a comment is on any more, for above its description.
 *
 * @since 0.0.0
 */
export function Deprecation({ comment, property }: CommentPartProps): JSX.Element {
  return <LabelledBlocks blocks={comment.deprecated} label="Deprecated" property={property} />;
}

/**
 * What a comment says of each type parameter, for under the signature that names them.
 *
 * @since 0.0.0
 */
export function TypeParameters({ comment, property }: CommentPartProps): JSX.Element {
  return <NamedList items={comment.typeParams} label="Type parameters" property={property} />;
}

/**
 * What a comment says beyond its description, the same for an export, a method and a property: what is passed,
 * returned and thrown, then remarks, examples and what to see also.
 *
 * @since 0.0.0
 */
export function CommentDetails({ comment, property }: CommentPartProps): JSX.Element {
  return (
    <>
      <NamedList items={comment.params} label="Parameters" property={property} />
      <LabelledBlocks blocks={comment.returns} label="Returns" property={property} />
      <NamedList linked items={comment.throws} label="Throws" property={property} />
      <LabelledBlocks blocks={comment.remarks} label="Remarks" property={property} />
      {comment.examples.map((blocks, index) => (
        <LabelledBlocks key={index} blocks={blocks} label="Example" property={property} />
      ))}
      <LabelledBlocks
        blocks={comment.see.length === 0 ? undefined : comment.see.flat()}
        label="See also"
        property={property}
      />
    </>
  );
}
