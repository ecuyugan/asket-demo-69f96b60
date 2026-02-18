import type { StoreConfig } from "../../types/index.js";
import { loadTemplate, interpolate, applyToneBlocks } from "./engine.js";

/**
 * Build the full system prompt from templates + store config.
 * Sections can be toggled on/off via `promptConfig.sections`.
 */
export function buildSystemPrompt(storeConfig: StoreConfig): string {
  const { displayName, businessName, promptConfig } = storeConfig;
  const {
    tone,
    writingStyle,
    businessType,
    persona,
    supportEmail,
    supportPhone,
    guardrails,
    customSystemPrompt,
    sections,
  } = promptConfig;

  // Full override via custom prompt
  if (customSystemPrompt) {
    return customSystemPrompt;
  }

  // ── Build conditional blocks ──────────────────────────────────
  let personalityBlock = "";
  if (sections.personality) {
    const raw = loadTemplate("personality");
    const toneApplied = applyToneBlocks(raw, tone);
    personalityBlock = interpolate(toneApplied, { tone, writingStyle });
  }

  let toolGuidanceBlock = "";
  if (sections.toolGuidance) {
    toolGuidanceBlock = loadTemplate("tool-guidance");
  }

  let scenariosBlock = "";
  if (sections.scenarios) {
    scenariosBlock = loadTemplate("scenarios");
  }

  let guardrailsBlock = "";
  if (sections.guardrails) {
    const raw = loadTemplate("guardrails");
    const supportParts: string[] = [];
    if (supportEmail) supportParts.push(`- Email: ${supportEmail}`);
    if (supportPhone) supportParts.push(`- Phone: ${supportPhone}`);
    const supportInfo =
      supportParts.length > 0
        ? supportParts.join("\n")
        : "- Contact the store directly for further assistance";
    const customRules =
      guardrails.length > 0
        ? "### Merchant-Specific Rules\n" +
          guardrails.map((r) => `- ${r}`).join("\n")
        : "";
    guardrailsBlock = interpolate(raw, {
      supportInfo,
      guardrails: customRules,
    });
  }

  let conversationFlowBlock = "";
  if (sections.conversationFlow) {
    conversationFlowBlock = loadTemplate("conversation-flow");
  }

  // ── Assemble master template ──────────────────────────────────
  const systemTemplate = loadTemplate("system");
  const prompt = interpolate(systemTemplate, {
    displayName,
    businessName,
    businessType,
    persona,
    personalityBlock,
    toolGuidanceBlock,
    scenariosBlock,
    guardrailsBlock,
    conversationFlowBlock,
  });

  // Collapse 3+ consecutive blank lines into 2
  return prompt.replace(/\n{3,}/g, "\n\n").trim();
}

// ── Follow-up instructions per tool ─────────────────────────────
const FOLLOWUP_MAP: Record<string, (ctx: Record<string, any>) => string> = {
  search_products: (ctx) => {
    const count = ctx.totalCount ?? ctx.products?.length ?? 0;
    if (count === 0) {
      return "No products matched. Suggest broadening the search or browsing all products. Ask if the customer wants to try different terms.";
    }
    return `Found ${count} product(s). Present 2-3 standout items conversationally — don't list all results. Mention what makes each special (price, feature, bestseller status). Ask if the customer wants details on any product or wants to add something to their cart.`;
  },

  get_product: (ctx) => {
    if (ctx.error || !ctx.product) {
      return "The product wasn't found. Suggest searching for it by name instead. Don't guess handles.";
    }
    const available = ctx.product?.availableForSale;
    if (available === false) {
      return "This product is currently sold out. Let the customer know and offer to search for similar alternatives.";
    }
    return "Show the key details: price, availability, and options. If the customer seems interested, ask which variant they'd like and suggest adding to cart.";
  },

  get_checkout_url: (ctx) => {
    if (ctx.error || !ctx.checkoutUrl) {
      return "No checkout URL available — the cart may be empty or expired. Suggest adding items first.";
    }
    return "Present the checkout link as the primary action — don't bury it. Format: share the link, mention X items totaling $Y. Keep it simple — they'll enter shipping and payment on the checkout page.";
  },

  get_brand_info: (_ctx) => {
    return "You now have the brand's official knowledge base loaded. ONLY cite facts, names, and details that appear in this document — never invent or assume information not explicitly stated. Weave brand identity into responses naturally — don't dump information.";
  },

  // ── Compound-key entries for manage_cart dispatcher ──────────────
  "manage_cart:add": (ctx) => {
    if (ctx.error || ctx.userErrors?.length) {
      return "Adding to cart failed. Explain the issue simply and suggest trying again. If the variant was invalid, suggest checking available variants first.";
    }
    return "Item added successfully! Mention the specific variant added (size, color) so the customer knows exactly what's in cart. Ask if they want to continue shopping or proceed to checkout.";
  },

  "manage_cart:view": (ctx) => {
    if (!ctx.cart || ctx.cart?.totalQuantity === 0) {
      return "The cart is empty. Suggest browsing products to find something they'd like.";
    }
    return "Summarize the cart contents conversationally — items, quantities, and total. Ask if they want to modify anything or proceed to checkout.";
  },

  "manage_cart:update": (ctx) => {
    if (ctx.error) {
      return "Cart update failed. Explain the issue and suggest viewing the cart to verify current items.";
    }
    return "Cart updated. Briefly confirm the change and mention the new total. Ask if they need anything else.";
  },

  // ── Compound-key entries for get_support_info dispatcher ─────────
  "get_support_info:shipping": (_ctx) => {
    return "Present the shipping information clearly. If exact rates aren't available, let them know rates are calculated at checkout and suggest proceeding to checkout to see options.";
  },

  "get_support_info:order_status": (ctx) => {
    if (ctx.error) {
      return "Could not look up the order. If not found, don't speculate — suggest double-checking the order number and email address.";
    }
    return "Share the order status information. If shipped, mention tracking info when available. If you can't look it up directly, guide them to check their confirmation email or contact support.";
  },

  "get_support_info:policies": (_ctx) => {
    return "Summarize the relevant policy in plain language. Don't dump the full legal text — highlight the key points the customer cares about.";
  },

  "get_support_info:returns": (ctx) => {
    if (ctx.error) {
      return "Could not initiate the return. Ensure the customer provides their order number and email. Suggest contacting support directly.";
    }
    return "The return request has been noted. Share the next steps clearly and mention the store's return policy if relevant.";
  },
};

/**
 * Build follow-up instructions for a tool call response.
 * Returns empty string if followup instructions are disabled.
 */
export function buildFollowupInstructions(
  toolName: string,
  resultContext: Record<string, any>
): string {
  const builder = FOLLOWUP_MAP[toolName];
  if (!builder) return "";
  const instruction = builder(resultContext);
  // Reinforce emoji ban on every tool response
  return `${instruction} Remember: never use emojis in your response.`;
}
