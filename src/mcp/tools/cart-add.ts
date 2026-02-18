import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { CART_CREATE, CART_LINES_ADD } from "../../shopify/mutations.js";
import { parseCart, parseUserErrors } from "../../shopify/types.js";

// In-memory cart store: conversationId -> { cartId, lastAccessed }
// Each ChatGPT conversation gets its own cart via the stable openai/session ID.
const cartStore = new Map<string, { cartId: string; lastAccessed: number }>();

// ── OpenAI session mapping ──────────────────────────────────────
// Maps ephemeral SSE sessionId → stable openai/session conversation ID.
// ChatGPT sends openai/session in _meta of every CallTool request.
const sessionMapping = new Map<string, string>();

/** Store the openai/session for an SSE session. Called from route handler. */
export function setOpenAiSession(sseSessionId: string, openaiSession: string): void {
  sessionMapping.set(sseSessionId, openaiSession);
}

/** Get the stable conversation ID for a given SSE session.
 *  Falls back to the SSE sessionId if no mapping exists. */
export function getConversationId(sseSessionId: string): string {
  return sessionMapping.get(sseSessionId) ?? sseSessionId;
}

/** Clean up mapping when SSE session closes. */
export function clearSessionMapping(sseSessionId: string): void {
  sessionMapping.delete(sseSessionId);
}

const CART_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

export function getCartStore() {
  return cartStore;
}

/**
 * Start periodic cleanup of expired cart entries.
 * Call once at server startup.
 */
export function startCartCleanup() {
  setInterval(() => {
    const now = Date.now();
    let removed = 0;
    for (const [key, entry] of cartStore) {
      if (now - entry.lastAccessed > CART_TTL_MS) {
        cartStore.delete(key);
        removed++;
      }
    }
    if (removed > 0) {
      console.log(`[cart-cleanup] Removed ${removed} expired cart(s), ${cartStore.size} remaining`);
    }
  }, CLEANUP_INTERVAL_MS);
}

export const cartAddInput = z.object({
  variantId: z
    .string()
    .describe("Shopify variant GID to add, e.g. 'gid://shopify/ProductVariant/123'"),
  quantity: z.number().int().min(1).default(1).describe("Quantity to add"),
  cartId: z
    .string()
    .optional()
    .describe("Shopify cart GID from a previous cart response"),
  conversationId: z
    .string()
    .default("default")
    .describe("Conversation/session ID for cart association"),
});

/**
 * Resolve a cart ID from explicit arg or session fallback.
 * Tier 1: explicit cartId from client (widget or LLM)
 * Tier 2: session-key fallback (stable via openai/session mapping)
 */
export function resolveCartId(args: { cartId?: string; conversationId: string }): string | null {
  if (args.cartId) return args.cartId;
  const entry = cartStore.get(args.conversationId);
  if (entry) { entry.lastAccessed = Date.now(); return entry.cartId; }
  return null;
}

/**
 * Store a cartId under the session key (backward compat fallback).
 */
export function storeCartId(cartId: string, conversationId: string): void {
  cartStore.set(conversationId, { cartId, lastAccessed: Date.now() });
}

export const cartAddDef = {
  name: "cart_add",
  description:
    "Add a product variant to the shopping cart. Creates a new cart if one doesn't exist for this conversation. Returns the updated cart with all items and the checkout URL.",
  inputSchema: {
    type: "object" as const,
    properties: {
      variantId: { type: "string", description: "Shopify variant GID" },
      quantity: { type: "number", description: "Quantity to add (default 1)" },
      conversationId: { type: "string", description: "Conversation/session ID" },
    },
    required: ["variantId"],
  },
};

export async function cartAdd(
  client: StorefrontClient,
  input: z.infer<typeof cartAddInput>
) {
  const parsed = cartAddInput.parse(input);
  const existingCartId = resolveCartId(parsed);

  if (existingCartId) {
    // Add to existing cart
    const data = await client.request<Record<string, any>>(CART_LINES_ADD, {
      cartId: existingCartId,
      lines: [{ merchandiseId: parsed.variantId, quantity: parsed.quantity }],
    });

    const errors = parseUserErrors(data.cartLinesAdd?.userErrors);
    if (errors.length > 0) {
      // Cart might be stale — create a new one
      cartStore.delete(parsed.conversationId);
      return createNewCart(client, parsed);
    }

    return {
      source: "storefront_api" as const,
      cart: parseCart(data.cartLinesAdd.cart),
    };
  }

  return createNewCart(client, parsed);
}

async function createNewCart(
  client: StorefrontClient,
  parsed: z.infer<typeof cartAddInput>
) {
  const data = await client.request<Record<string, any>>(CART_CREATE, {
    input: {
      lines: [{ merchandiseId: parsed.variantId, quantity: parsed.quantity }],
    },
  });

  const errors = parseUserErrors(data.cartCreate?.userErrors);
  if (errors.length > 0) {
    return {
      source: "storefront_api" as const,
      error: "Failed to create cart",
      userErrors: errors,
    };
  }

  const cart = parseCart(data.cartCreate.cart);
  storeCartId(cart.id, parsed.conversationId);
  return {
    source: "storefront_api" as const,
    cart,
  };
}
