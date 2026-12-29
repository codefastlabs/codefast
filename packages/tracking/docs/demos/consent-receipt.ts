import type { ConsentReceiptInput } from "@codefast/tracking";
import { recordConsentReceiptFromRequest } from "@codefast/tracking/adapters/tanstack-start";
import { createDurableReceiptStore } from "@codefast/tracking/server/consent-receipt-store";
import { createServerFn } from "@tanstack/react-start";

import { receiptTable } from "./sample-receipt-table";

export const recordConsentReceipt = createServerFn({ method: "POST" })
  .validator((input: ConsentReceiptInput) => input)
  .handler(({ data }) =>
    recordConsentReceiptFromRequest({
      input: data,
      store: createDurableReceiptStore({
        backend: {
          get: (id) => receiptTable.find(id),
          // Never overwrite: a receipt sent twice is stored once.
          put: (id, receipt) => receiptTable.insertIfAbsent(id, receipt),
        },
      }),
    }),
  );
