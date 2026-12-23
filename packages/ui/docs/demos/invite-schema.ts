import * as z from "zod";

export const inviteSchema = z.object({
  email: z.email("Enter an email address, such as ada@example.com."),
  note: z.string().max(80, "Use at most 80 characters."),
});

export type Invite = z.infer<typeof inviteSchema>;
