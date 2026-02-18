import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { parseCart } from "../../shopify/types.js";
import { resolveCartId } from "./cart-add.js";

export const cartViewInput = z.object({
  cartId: z
    .string()
    .optional()
    .describe("Shopify cart GID from a previous cart response"),
  conversationId: z
    .string()
    .default("default")
    .describe("Conversation/session ID"),
});

export const cartViewDef = {
  name: "cart_view",
  description:
    "View the current shopping cart contents, including all items, quantities, prices, and the total.",
  inputSchema: {
    type: "object" as const,
    properties: {
      conversationId: { type: "string", description: "Conversation/session ID" },
    },
    required: [],
  },
};

const CART_QUERY = /* GraphQL */ `
  query GetCart($cartId: ID!) {
    cart(id: $cartId) {
      id
      checkoutUrl
      totalQuantity
      createdAt
      updatedAt
      cost {
        subtotalAmount { amount currencyCode }
        totalAmount { amount currencyCode }
        totalTaxAmount { amount currencyCode }
      }
      lines(first: 50) {
        edges {
          node {
            id
            quantity
            merchandise {
              ... on ProductVariant {
                id
                title
                product { title handle }
                price { amount currencyCode }
                image { url altText }
                selectedOptions { name value }
              }
            }
            cost {
              totalAmount { amount currencyCode }
              amountPerQuantity { amount currencyCode }
              compareAtAmountPerQuantity { amount currencyCode }
            }
          }
        }
      }
    }
  }
`;

export async function cartView(
  client: StorefrontClient,
  input: z.infer<typeof cartViewInput>
) {
  const parsed = cartViewInput.parse(input);
  const cartId = resolveCartId(parsed);

  if (!cartId) {
    return {
      source: "storefront_api" as const,
      cart: null,
      message: "No cart exists yet. Add items to create one.",
    };
  }

  const data = await client.request<Record<string, any>>(CART_QUERY, { cartId });

  if (!data.cart) {
    return {
      source: "storefront_api" as const,
      cart: null,
      message: "Cart expired. Add items to create a new one.",
    };
  }

  return {
    source: "storefront_api" as const,
    cart: parseCart(data.cart),
  };
}
