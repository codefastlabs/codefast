import type { Expression, Program } from "estree";
import { valueToEstree } from "estree-util-value-to-estree";
import type { MdxJsxAttribute, MdxJsxFlowElement } from "mdast-util-mdx";

/**
 * Reads an attribute as the literal a page wrote: a string, a bare attribute (`true`), or a string, number or boolean
 * in braces; `undefined` for anything else, which the guard rejects.
 *
 * @since 0.0.0
 */
export function attributeLiteral(attribute: MdxJsxAttribute): { readonly value: unknown } | undefined {
  const { value } = attribute;

  if (value === null || value === undefined) {
    return { value: true };
  }

  if (typeof value === "string") {
    return { value };
  }

  const program = value.data?.estree;
  const statement = program?.body[0];

  if (program?.body.length !== 1 || statement?.type !== "ExpressionStatement") {
    return undefined;
  }

  const expression: Expression = statement.expression;

  if (expression.type === "Literal" && !("regex" in expression) && !("bigint" in expression)) {
    return { value: expression.value };
  }

  if (
    expression.type === "UnaryExpression" &&
    expression.operator === "-" &&
    expression.argument.type === "Literal" &&
    typeof expression.argument.value === "number"
  ) {
    return { value: -expression.argument.value };
  }

  return undefined;
}

/**
 * A tag's props as the page wrote them, read through {@link attributeLiteral}; a prop that is not a literal is left
 * out, since the guard fails the page on it first.
 *
 * @since 0.0.0
 */
export function literalProps(element: Pick<MdxJsxFlowElement, "attributes">): Record<string, unknown> {
  const props: Record<string, unknown> = {};

  for (const attribute of element.attributes) {
    if (attribute.type === "mdxJsxAttribute") {
      const literal = attributeLiteral(attribute);

      if (literal !== undefined) {
        props[attribute.name] = literal.value;
      }
    }
  }

  return props;
}

/**
 * A string prop of a tag, however the page quoted it (`name="x"` or `name={"x"}`).
 *
 * @since 0.0.0
 */
export function stringProp(element: Pick<MdxJsxFlowElement, "attributes">, name: string): string | undefined {
  const value = literalProps(element)[name];

  return typeof value === "string" ? value : undefined;
}

/**
 * A JSX attribute whose value is a JSON-like literal, written as the expression MDX compiles it from.
 *
 * @since 0.0.0
 */
export function expressionAttribute(name: string, value: unknown): MdxJsxAttribute {
  const program: Program = {
    body: [{ expression: valueToEstree(value), type: "ExpressionStatement" }],
    sourceType: "module",
    type: "Program",
  };

  return {
    name,
    type: "mdxJsxAttribute",
    value: { data: { estree: program }, type: "mdxJsxAttributeValueExpression", value: JSON.stringify(value) },
  };
}
