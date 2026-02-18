import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { GET_SHOP_POLICIES } from "../../shopify/queries.js";

export const getStorePoliciesInput = z.object({
  type: z
    .enum(["refund", "shipping", "privacy", "terms", "all"])
    .default("all")
    .describe("Which policy to retrieve"),
});

export const getStorePoliciesDef = {
  name: "get_store_policies",
  description:
    "Get the store's policies including return/refund policy, shipping policy, privacy policy, and terms of service.",
  inputSchema: {
    type: "object" as const,
    properties: {
      type: {
        type: "string",
        enum: ["refund", "shipping", "privacy", "terms", "all"],
        description: "Policy type (default: all)",
      },
    },
    required: [],
  },
};

export async function getStorePolicies(
  client: StorefrontClient,
  input: z.infer<typeof getStorePoliciesInput>
) {
  const parsed = getStorePoliciesInput.parse(input);
  const data = await client.request<Record<string, any>>(GET_SHOP_POLICIES);

  const shop = data.shop;
  const policies: Record<string, any> = {};

  if (parsed.type === "all" || parsed.type === "refund") {
    policies.refund = shop.refundPolicy ?? { message: "No refund policy published" };
  }
  if (parsed.type === "all" || parsed.type === "shipping") {
    policies.shipping = shop.shippingPolicy ?? { message: "No shipping policy published" };
  }
  if (parsed.type === "all" || parsed.type === "privacy") {
    policies.privacy = shop.privacyPolicy ?? { message: "No privacy policy published" };
  }
  if (parsed.type === "all" || parsed.type === "terms") {
    policies.terms = shop.termsOfService ?? { message: "No terms of service published" };
  }

  return {
    source: "storefront_api" as const,
    policies,
  };
}
