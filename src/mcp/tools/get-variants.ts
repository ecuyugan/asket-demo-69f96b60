import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { GET_PRODUCT } from "../../shopify/queries.js";
import { flattenEdges } from "../../shopify/types.js";

export const getVariantsInput = z.object({
  handle: z.string().describe("Product handle to get variants for"),
});

export const getVariantsDef = {
  name: "get_variants",
  description:
    "List all variants for a product, including sizes, colors, prices, and stock availability. Useful for helping customers choose the right option.",
  inputSchema: {
    type: "object" as const,
    properties: {
      handle: { type: "string", description: "Product handle" },
    },
    required: ["handle"],
  },
};

export async function getVariants(
  client: StorefrontClient,
  input: z.infer<typeof getVariantsInput>
) {
  const parsed = getVariantsInput.parse(input);
  const data = await client.request<Record<string, any>>(GET_PRODUCT, {
    handle: parsed.handle,
  });

  if (!data.product) {
    return {
      source: "storefront_api" as const,
      error: `Product "${parsed.handle}" not found`,
      variants: [],
    };
  }

  const variants = flattenEdges(data.product.variants);
  return {
    source: "storefront_api" as const,
    productTitle: data.product.title,
    variants,
  };
}
