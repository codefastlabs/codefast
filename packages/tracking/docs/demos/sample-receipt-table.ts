import type { ConsentReceipt } from "@codefast/tracking";

const rows = new Map<string, ConsentReceipt>();

/** A stand-in for a table of your database, which forgets everything when the process ends. */
export const receiptTable = {
  async find(receiptId: string): Promise<ConsentReceipt | undefined> {
    return rows.get(receiptId);
  },
  async insertIfAbsent(receiptId: string, receipt: ConsentReceipt): Promise<void> {
    if (!rows.has(receiptId)) {
      rows.set(receiptId, receipt);
    }
  },
};
