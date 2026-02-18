import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import type { StoreConfig } from "../../types/index.js";
import { getShippingEstimate } from "./get-shipping-estimate.js";
import { getOrderStatus } from "./get-order-status.js";
import { getStorePolicies } from "./get-store-policies.js";
import { initiateReturn } from "./initiate-return.js";

export const getSupportInfoInput = z.object({
  topic: z
    .enum(["shipping", "order_status", "policies", "returns"])
    .describe(
      "Support topic: 'shipping' = estimated costs/delivery, 'order_status' = track an order, 'policies' = store policies, 'returns' = initiate a return"
    ),
  // Shipping params
  country: z.string().optional().describe("Country code for shipping estimate, e.g. 'US', 'GB'"),
  zip: z.string().optional().describe("ZIP/postal code for shipping estimate"),
  // Order status params
  orderNumber: z.string().optional().describe("Order number (required for order_status and returns)"),
  email: z.string().optional().describe("Customer email (required for order_status and returns)"),
  // Policy params
  policyType: z
    .enum(["refund", "shipping", "privacy", "terms", "all"])
    .optional()
    .describe("Which policy to retrieve (default: all)"),
  // Return params
  reason: z.string().optional().describe("Reason for return"),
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

export async function getSupportInfo(
  client: StorefrontClient,
  input: z.infer<typeof getSupportInfoInput>,
  storeConfig?: StoreConfig
) {
  const parsed = getSupportInfoInput.parse(input);

  switch (parsed.topic) {
    case "shipping": {
      return getShippingEstimate(
        client,
        { country: parsed.country ?? "US", zip: parsed.zip },
        storeConfig
      );
    }

    case "order_status": {
      if (!parsed.orderNumber || !parsed.email) {
        return {
          source: "knowledge_base" as const,
          error: "orderNumber and email are required for topic='order_status'",
        };
      }
      return getOrderStatus(client, {
        orderNumber: parsed.orderNumber,
        email: parsed.email,
      });
    }

    case "policies": {
      return getStorePolicies(client, {
        type: parsed.policyType ?? "all",
      });
    }

    case "returns": {
      if (!parsed.orderNumber || !parsed.email) {
        return {
          source: "knowledge_base" as const,
          error: "orderNumber and email are required for topic='returns'",
        };
      }
      return initiateReturn(
        client,
        {
          orderNumber: parsed.orderNumber,
          email: parsed.email,
          reason: parsed.reason,
          items: parsed.items,
        },
        storeConfig
      );
    }

    default:
      return {
        source: "knowledge_base" as const,
        error: `Unknown topic: ${parsed.topic}`,
      };
  }
}
