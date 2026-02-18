import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { CART_LINES_REMOVE } from "../../shopify/mutations.js";
import { parseCart, parseUserErrors } from "../../shopify/types.js";
import { resolveCartId } from "./cart-add.js";

export const cartRemoveInput = z.object({
  lineIds: z
    .array(z.string())
    .min(1)
    .describe("Cart line item IDs to remove"),
  cartId: z
    .string()
    .optional()
    .describe("Shopify cart GID from a previous cart response"),
  conversationId: z
    .string()
    .default("default")
    .describe("Conversation/session ID"),
});

export const cartRemoveDef = {
  name: "cart_remove",
  description:
    "Remove one or more items from the cart by their line item IDs. Returns the updated cart.",
  inputSchema: {
    type: "object" as const,
    properties: {
      lineIds: {
        type: "array",
        items: { type: "string" },
        description: "Cart line item IDs to remove",
      },
      conversationId: { type: "string", description: "Conversation/session ID" },
    },
    required: ["lineIds"],
  },
};

export async function cartRemove(
  client: StorefrontClient,
  input: z.infer<typeof cartRemoveInput>
) {
  const parsed = cartRemoveInput.parse(input);
  const cartId = resolveCartId(parsed);

  if (!cartId) {
    return {
      source: "storefront_api" as const,
      error: "No cart exists. Nothing to remove.",
    };
  }

  const data = await client.request<Record<string, any>>(CART_LINES_REMOVE, {
    cartId,
    lineIds: parsed.lineIds,
  });

  const errors = parseUserErrors(data.cartLinesRemove?.userErrors);
  if (errors.length > 0) {
    return {
      source: "storefront_api" as const,
      error: "Failed to remove items from cart",
      userErrors: errors,
    };
  }

  return {
    source: "storefront_api" as const,
    cart: parseCart(data.cartLinesRemove.cart),
  };
}
