import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import type { StoreConfig } from "../../types/index.js";

export const getShippingEstimateInput = z.object({
  country: z.string().describe("Country code, e.g. 'US', 'GB', 'AU'"),
  zip: z.string().optional().describe("ZIP/postal code"),
});

export const getShippingEstimateDef = {
  name: "get_shipping_estimate",
  description:
    "Get estimated shipping options and costs based on destination country and ZIP code. Note: exact rates are determined at checkout.",
  inputSchema: {
    type: "object" as const,
    properties: {
      country: { type: "string", description: "Country code (e.g. 'US')" },
      zip: { type: "string", description: "ZIP/postal code" },
    },
    required: ["country"],
  },
};

export async function getShippingEstimate(
  _client: StorefrontClient,
  input: z.infer<typeof getShippingEstimateInput>,
  storeConfig?: StoreConfig
) {
  const parsed = getShippingEstimateInput.parse(input);

  // The Storefront API doesn't expose shipping rates directly outside of checkout.
  // This tool provides a knowledge-base response based on the store's shipping policy.
  return {
    source: "knowledge_base" as const,
    country: parsed.country,
    zip: parsed.zip,
    message:
      "Exact shipping rates are calculated at checkout based on your location and cart contents. " +
      "You can proceed to checkout to see available shipping options and costs.",
    tip: "Use the get_checkout_url tool to generate a checkout link where shipping rates will be displayed.",
  };
}
