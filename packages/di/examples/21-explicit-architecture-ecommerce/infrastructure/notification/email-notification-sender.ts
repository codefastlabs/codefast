/** A `NotificationSender` adapter delivering over email — a runnable mock that logs the message. */

import { injectable } from "@codefast/di";

import type { NotificationSender } from "#examples/21-explicit-architecture-ecommerce/application/ports/notification-sender";

/** Delivers over the `email` channel by printing the message after one asynchronous hop. */
@injectable()
export class EmailNotificationSender implements NotificationSender {
  readonly channel = "email";

  async send(recipient: string, message: string): Promise<void> {
    // One asynchronous hop stands in for the network; senders run together, so a timer would let load reorder them.
    await Promise.resolve();
    console.log(`    [email→${recipient}] ${message}`);
  }
}
