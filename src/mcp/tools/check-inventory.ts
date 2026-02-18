import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { GET_PRODUCT_BY_ID } from "../../shopify/queries.js";
import { flattenEdges } from "../../shopify/types.js";

export const checkInventoryInput = z.object({
  variantId: z.string().describe("Shopify variant GID, e.g. 'gid://shopify/ProductVariant/123'"),
});

export const checkInventoryDef = {
  name: "check_inventory",
  description:
    "Check real-time stock availability for a specific product variant. Returns whether the item is available for sale and the quantity in stock.",
  inputSchema: {
    type: "object" as const,
    properties: {
      variantId: { type: "string", description: "Shopify variant GID" },
    },
    required: ["variantId"],
  },
};

export async function checkInventory(
  client: StorefrontClient,
  input: z.infer<typeof checkInventoryInput>
) {
  const parsed = checkInventoryInput.parse(input);

  // Extract the product ID from the variant ID if needed, or query via variant
  // The Storefront API doesn't have a direct variant lookup, so we use a node query
  const VARIANT_QUERY = /* GraphQL */ `
    query GetVariant($id: ID!) {
      node(id: $id) {
        ... on ProductVariant {
          id
          title
          availableForSale
          price { amount currencyCode }
          selectedOptions { name value }
          product { title handle }
        }
      }
    }
  `;

  const data = await client.request<Record<string, any>>(VARIANT_QUERY, {
    id: parsed.variantId,
  });

  if (!data.node) {
    return {
      source: "storefront_api" as const,
      error: `Variant "${parsed.variantId}" not found`,
      available: false,
    };
  }

  return {
    source: "storefront_api" as const,
    variant: data.node,
    available: data.node.availableForSale ?? false,
    quantityAvailable: data.node.quantityAvailable ?? null,
  };
}
