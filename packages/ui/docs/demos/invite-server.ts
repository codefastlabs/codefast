// #region server
import { createServerFn } from "@tanstack/react-start";

import { inviteSchema } from "./invite-schema";

export const sendInvite = createServerFn({ method: "POST" })
  .validator(inviteSchema)
  .handler(async ({ data }): Promise<{ emailError?: string }> => {
    if (await isMember(data.email)) {
      return { emailError: `${data.email} is already a member.` };
    }

    await deliver(data);

    return {};
  });
// #endregion

/** Stands in for a look-up in the app's own database. */
async function isMember(email: string): Promise<boolean> {
  return Promise.resolve(email === "ada@example.com");
}

/** Stands in for the app's own mail service. */
async function deliver(invite: { readonly email: string; readonly note: string }): Promise<void> {
  if (invite.email === "down@example.com") {
    throw new Error("The mail service does not answer.");
  }

  return Promise.resolve();
}
