import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { CART_LINES_UPDATE } from "../../shopify/mutations.js";
import { parseCart, parseUserErrors } from "../../shopify/types.js";
import { resolveCartId } from "./cart-add.js";

export const cartUpdateInput = z.object({
  lineId: z.string().describe("Cart line item ID to update"),
  quantity: z.number().int().min(0).describe("New quantity (0 to remove)"),
  cartId: z
    .string()
    .optional()
    .describe("Shopify cart GID from a previous cart response"),
  conversationId: z
    .string()
    .default("default")
    .describe("Conversation/session ID"),
});

export const cartUpdateDef = {
  name: "cart_update",
  description:
    "Update the quantity of an item in the cart. Set quantity to 0 to remove it. Returns the updated cart.",
  inputSchema: {
    type: "object" as const,
    properties: {
      lineId: { type: "string", description: "Cart line item ID" },
      quantity: { type: "number", description: "New quantity (0 to remove)" },
      conversationId: { type: "string", description: "Conversation/session ID" },
    },
    required: ["lineId", "quantity"],
  },
};

export async function cartUpdate(
  client: StorefrontClient,
  input: z.infer<typeof cartUpdateInput>
) {
  const parsed = cartUpdateInput.parse(input);
  const cartId = resolveCartId(parsed);

  if (!cartId) {
    return {
      source: "storefront_api" as const,
      error: "No cart exists. Add items first.",
    };
  }

  const data = await client.request<Record<string, any>>(CART_LINES_UPDATE, {
    cartId,
    lines: [{ id: parsed.lineId, quantity: parsed.quantity }],
  });

  const errors = parseUserErrors(data.cartLinesUpdate?.userErrors);
  if (errors.length > 0) {
    return {
      source: "storefront_api" as const,
      error: "Failed to update cart",
      userErrors: errors,
    };
  }

  return {
    source: "storefront_api" as const,
    cart: parseCart(data.cartLinesUpdate.cart),
  };
}
