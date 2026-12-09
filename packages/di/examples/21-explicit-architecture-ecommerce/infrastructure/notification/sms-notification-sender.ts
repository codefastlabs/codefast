/** A `NotificationSender` adapter delivering over SMS — a runnable mock that logs the message. */

import { injectable } from "@codefast/di";

import type { NotificationSender } from "#examples/21-explicit-architecture-ecommerce/application/ports/notification-sender";

/** Delivers over the `sms` channel by printing the message after one asynchronous hop. */
@injectable()
export class SmsNotificationSender implements NotificationSender {
  readonly channel = "sms";

  async send(recipient: string, message: string): Promise<void> {
    // One asynchronous hop stands in for the network; senders run together, so a timer would let load reorder them.
    await Promise.resolve();
    console.log(`    [sms→${recipient}] ${message}`);
  }
}
