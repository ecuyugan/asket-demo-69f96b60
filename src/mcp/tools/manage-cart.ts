import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { cartAdd } from "./cart-add.js";
import { cartView } from "./cart-view.js";
import { cartUpdate } from "./cart-update.js";
import { cartRemove } from "./cart-remove.js";

export const manageCartInput = z.object({
  action: z
    .enum(["add", "view", "update"])
    .describe(
      "Cart action: 'add' = add a variant to cart, 'view' = show cart contents, 'update' = change quantity (set quantity=0 to remove)"
    ),
  variantId: z
    .string()
    .optional()
    .describe("Shopify variant GID (required for action='add'), e.g. 'gid://shopify/ProductVariant/123'"),
  quantity: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Quantity: for 'add' defaults to 1, for 'update' set to 0 to remove the item"),
  lineId: z
    .string()
    .optional()
    .describe("Cart line item ID (required for action='update'), from previous cart_view results"),
  cartId: z
    .string()
    .optional()
    .describe("Shopify cart GID from a previous cart response (e.g. 'gid://shopify/Cart/...'). Pass this to operate on an existing cart."),
  conversationId: z
    .string()
    .default("default")
    .describe("Conversation/session ID for cart association"),
});

export async function manageCart(
  client: StorefrontClient,
  input: z.infer<typeof manageCartInput>
) {
  const parsed = manageCartInput.parse(input);

  switch (parsed.action) {
    case "add": {
      if (!parsed.variantId) {
        return {
          source: "storefront_api" as const,
          error: "variantId is required for action='add'",
        };
      }
      return cartAdd(client, {
        variantId: parsed.variantId,
        quantity: parsed.quantity ?? 1,
        cartId: parsed.cartId,
        conversationId: parsed.conversationId,
      });
    }

    case "view": {
      return cartView(client, {
        cartId: parsed.cartId,
        conversationId: parsed.conversationId,
      });
    }

    case "update": {
      if (!parsed.lineId) {
        return {
          source: "storefront_api" as const,
          error: "lineId is required for action='update'",
        };
      }
      const quantity = parsed.quantity ?? 1;
      // quantity=0 means remove the item
      if (quantity === 0) {
        return cartRemove(client, {
          lineIds: [parsed.lineId],
          cartId: parsed.cartId,
          conversationId: parsed.conversationId,
        });
      }
      return cartUpdate(client, {
        lineId: parsed.lineId,
        quantity,
        cartId: parsed.cartId,
        conversationId: parsed.conversationId,
      });
    }

    default:
      return {
        source: "storefront_api" as const,
        error: `Unknown action: ${parsed.action}`,
      };
  }
}
