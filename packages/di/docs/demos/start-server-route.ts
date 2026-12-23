import { createFileRoute } from "@tanstack/react-router";

import { getRoot, Orders, RequestIdToken } from "./start-container";

export const Route = createFileRoute("/api/orders/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const root = await getRoot();
        await using scope = root.createChild();

        scope.bind(RequestIdToken).toConstantValue(crypto.randomUUID());

        return Response.json(scope.resolve(Orders).find(params.id));
      },
    },
  },
});
