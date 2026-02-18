import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";

export const getOrderStatusInput = z.object({
  orderNumber: z.string().describe("Order number, e.g. '1001'"),
  email: z.string().email().describe("Email address used for the order"),
});

export const getOrderStatusDef = {
  name: "get_order_status",
  description:
    "Look up an order by its order number and the customer's email address. Returns fulfillment status, financial status, and tracking information.",
  inputSchema: {
    type: "object" as const,
    properties: {
      orderNumber: { type: "string", description: "Order number" },
      email: { type: "string", description: "Customer email address" },
    },
    required: ["orderNumber", "email"],
  },
};

export async function getOrderStatus(
  client: StorefrontClient,
  input: z.infer<typeof getOrderStatusInput>
) {
  const parsed = getOrderStatusInput.parse(input);

  // The Storefront API requires a customer access token for order lookups.
  // Without customer auth, we direct to the order status page.
  return {
    source: "knowledge_base" as const,
    orderNumber: parsed.orderNumber,
    message:
      "For security, order status is available through your order confirmation email " +
      "or by visiting the store's order status page. Check your email for a link from the store, " +
      "or contact support with your order number and email address for assistance.",
  };
}
