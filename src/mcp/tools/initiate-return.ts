import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import type { StoreConfig } from "../../types/index.js";

export const initiateReturnInput = z.object({
  orderNumber: z.string().describe("Order number for the return"),
  email: z.string().email().describe("Email address used for the order"),
  reason: z.string().optional().describe("Reason for the return"),
  items: z
    .array(
      z.object({
        productName: z.string(),
        quantity: z.number().int().min(1).default(1),
      })
    )
    .optional()
    .describe("Items to return"),
});

export const initiateReturnDef = {
  name: "initiate_return",
  description:
    "Start a return or exchange process for an order. Provides instructions and collects details about the return request.",
  inputSchema: {
    type: "object" as const,
    properties: {
      orderNumber: { type: "string", description: "Order number" },
      email: { type: "string", description: "Customer email" },
      reason: { type: "string", description: "Return reason" },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            productName: { type: "string" },
            quantity: { type: "number" },
          },
          required: ["productName"],
        },
        description: "Items to return",
      },
    },
    required: ["orderNumber", "email"],
  },
};

export async function initiateReturn(
  _client: StorefrontClient,
  input: z.infer<typeof initiateReturnInput>,
  storeConfig?: StoreConfig
) {
  const parsed = initiateReturnInput.parse(input);
  const supportEmail = storeConfig?.promptConfig?.supportEmail;

  return {
    source: "knowledge_base" as const,
    orderNumber: parsed.orderNumber,
    returnRequest: {
      status: "initiated",
      items: parsed.items ?? [],
      reason: parsed.reason,
    },
    instructions: [
      "Your return request has been noted.",
      supportEmail
        ? `Please email ${supportEmail} with your order number (#${parsed.orderNumber}) to complete the return process.`
        : `Please contact the store's customer support with your order number (#${parsed.orderNumber}) to complete the return process.`,
      "Have your order confirmation email ready for reference.",
      "Returns are subject to the store's return policy. Use the get_store_policies tool to review the refund policy.",
    ],
  };
}
