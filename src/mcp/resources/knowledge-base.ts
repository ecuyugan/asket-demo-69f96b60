import type { StoreConfig } from "../../types/index.js";

export const knowledgeBaseResource = {
  uri: "shopify://store/knowledge-base",
  name: "Support Knowledge Base",
  description: "Store support configuration, FAQs, and guidelines",
  mimeType: "application/json",
};

export function getKnowledgeBase(storeConfig: StoreConfig) {
  const { promptConfig } = storeConfig;
  return {
    persona: promptConfig.persona,
    tone: promptConfig.tone,
    businessType: promptConfig.businessType,
    guardrails: promptConfig.guardrails,
    support: {
      email: promptConfig.supportEmail ?? null,
      phone: promptConfig.supportPhone ?? null,
    },
    guidelines: [
      "Always be helpful and accurate with product information.",
      "Never make up product details — only share information from the Shopify store.",
      "When a product is out of stock, suggest similar alternatives if possible.",
      "Always provide the checkout URL when the customer is ready to purchase.",
      "Respect the store's return and refund policies.",
      ...promptConfig.guardrails,
    ],
  };
}
