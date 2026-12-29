/** Finds the components of a module and the parameter their props arrive in. */

import type { OxcNode } from "#core/oxc-node";
import { isOxcNode, programStatements } from "#core/oxc-node";

const FUNCTION_DECLARATION_TYPES = new Set(["FunctionDeclaration", "TSDeclareFunction"]);
const FUNCTION_EXPRESSION_TYPES = new Set(["ArrowFunctionExpression", "FunctionExpression"]);

/** JSX renders a capitalised name as a component and a lowercase one as a host element. */
const COMPONENT_NAME = /^[A-Z]/;

function isComponentName(node: unknown): boolean {
  return isOxcNode(node) && typeof node.name === "string" && COMPONENT_NAME.test(node.name);
}

/** Returns the functions an initialiser is: itself, or each one passed to the call it is, such as `memo(…)`. */
function functionsOfExpression(expression: OxcNode): Array<OxcNode> {
  if (expression.type === "ParenthesizedExpression" && isOxcNode(expression.expression)) {
    return functionsOfExpression(expression.expression);
  }
  if (FUNCTION_EXPRESSION_TYPES.has(expression.type)) {
    return [expression];
  }
  if (expression.type === "CallExpression" && Array.isArray(expression.arguments)) {
    return expression.arguments.filter(isOxcNode).flatMap(functionsOfExpression);
  }
  return [];
}

/**
 * Returns the components a top-level statement declares: a capitalised function, or the functions a
 * capitalised binding holds; a function nested in another is never one.
 */
function componentsOfStatement(statement: OxcNode): Array<OxcNode> {
  const declaration =
    (statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration") &&
    isOxcNode(statement.declaration)
      ? statement.declaration
      : statement;
  if (FUNCTION_DECLARATION_TYPES.has(declaration.type)) {
    return isComponentName(declaration.id) ? [declaration] : [];
  }
  if (declaration.type === "VariableDeclaration" && Array.isArray(declaration.declarations)) {
    return declaration.declarations
      .filter(isOxcNode)
      .flatMap(({ id, init }) => (isComponentName(id) && isOxcNode(init) ? functionsOfExpression(init) : []));
  }
  // `export default memo(function Row(…))` names the component on the function itself.
  return statement.type === "ExportDefaultDeclaration"
    ? functionsOfExpression(declaration).filter((fn) => isComponentName(fn.id))
    : [];
}

/**
 * Returns the functions of every module-level component in a parsed program.
 *
 * @since 0.21.0
 */
export function componentsOf(program: unknown): Array<OxcNode> {
  return programStatements(program).flatMap(componentsOfStatement);
}

/**
 * Returns whether a node is a function, declared or written as an expression.
 *
 * @since 0.21.0
 */
export function isFunctionNode(node: OxcNode): boolean {
  return FUNCTION_DECLARATION_TYPES.has(node.type) || FUNCTION_EXPRESSION_TYPES.has(node.type);
}

/**
 * Returns the binding of a function's first parameter, past a `this` parameter and a default value.
 *
 * @since 0.21.0
 */
export function firstParameterOf(fn: OxcNode): OxcNode | undefined {
  const params = Array.isArray(fn.params) ? fn.params.filter(isOxcNode) : [];
  const first = params.find((param) => !(param.type === "Identifier" && param.name === "this"));
  return first?.type === "AssignmentPattern" && isOxcNode(first.left) ? first.left : first;
}

/**
 * Returns the nodes directly under a node, in the order of its fields.
 *
 * @since 0.21.0
 */
export function childNodes(node: OxcNode): Array<OxcNode> {
  return Object.values(node)
    .flatMap((value: unknown) => (Array.isArray(value) ? value : [value]))
    .filter(isOxcNode);
}
