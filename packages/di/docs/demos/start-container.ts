/** The one container of a TanStack Start server, and the services a request resolves from a child of it. */
import { Container, injectable, token, validate } from "@codefast/di";

interface Order {
  readonly id: string;
  readonly placedIn: string;
}

export const RequestIdToken = token<string>("shop:RequestId");

@injectable([RequestIdToken])
export class Orders {
  constructor(private readonly requestId: string) {}

  find(id: string): Order {
    return { id, placedIn: this.requestId };
  }
}

async function createRoot(): Promise<Container> {
  const container = Container.create();

  container.bind(Orders).toSelf().scoped();
  validate(container);
  await container.initializeAsync();

  return container;
}

let root: Promise<Container> | undefined;

export function getRoot(): Promise<Container> {
  root ??= createRoot().catch((error: unknown) => {
    root = undefined; // The next request tries again.

    throw error;
  });

  return root;
}
