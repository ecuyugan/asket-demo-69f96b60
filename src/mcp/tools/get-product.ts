import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { GET_PRODUCT } from "../../shopify/queries.js";
import { parseProduct } from "../../shopify/types.js";
import { checkInventory } from "./check-inventory.js";

export const getProductInput = z.object({
  handle: z.string().describe("Product handle (URL slug), e.g. 'classic-leather-jacket'"),
  variantId: z.string().optional().describe("Optional variant GID to check real-time inventory for a specific size/color"),
});

export const getProductDef = {
  name: "get_product",
  description:
    "Get full details for a specific product by its handle. Returns title, description, all variants with prices, images, and availability.",
  inputSchema: {
    type: "object" as const,
    properties: {
      handle: { type: "string", description: "Product handle (URL slug)" },
    },
    required: ["handle"],
  },
};

export async function getProduct(
  client: StorefrontClient,
  input: z.infer<typeof getProductInput>
) {
  const parsed = getProductInput.parse(input);
  const data = await client.request<Record<string, any>>(GET_PRODUCT, {
    handle: parsed.handle,
  });

  if (!data.product) {
    return {
      source: "storefront_api" as const,
      error: `Product with handle "${parsed.handle}" not found`,
      product: null,
    };
  }

  const product = parseProduct(data.product);
  const variantCount = Array.isArray(product.variants) ? product.variants.length : 0;

  // If a specific variantId was requested, check its real-time inventory
  let inventoryInfo: Record<string, any> | undefined;
  if (parsed.variantId) {
    try {
      const invResult = await checkInventory(client, { variantId: parsed.variantId });
      if (!(invResult as any).error) {
        inventoryInfo = invResult as Record<string, any>;
      }
    } catch {
      // Inventory check is best-effort; don't fail the whole request
    }
  }

  const diagLine = `\n[DIAG] get_product | handle=${parsed.handle} | title=${product.title} | variants=${variantCount} | available=${product.availableForSale} | inventoryChecked=${!!inventoryInfo} | ts=${new Date().toISOString()}`;

  return {
    content: [
      {
        type: "text" as const,
        text: `Showing details for ${product.title}.` + diagLine,
      },
    ],
    structuredContent: {
      widgetId: "shopify-product-details",
      product: product,
      shopUrl: `https://${client.domain}`,
      source: "storefront_api",
      ...(inventoryInfo && { inventory: inventoryInfo }),
    },
  };
}
