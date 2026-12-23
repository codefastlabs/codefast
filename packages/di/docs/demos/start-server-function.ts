import { createMiddleware, createServerFn } from "@tanstack/react-start";

import { getRoot, Orders, RequestIdToken } from "./start-container";

const requestScope = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const root = await getRoot();
  await using scope = root.createChild();

  scope.bind(RequestIdToken).toConstantValue(crypto.randomUUID());

  return await next({ context: { scope } });
});

export const findOrder = createServerFn()
  .middleware([requestScope])
  .validator((id: string) => id)
  .handler(({ context, data }) => context.scope.resolve(Orders).find(data));
