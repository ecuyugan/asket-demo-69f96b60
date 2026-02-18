import type { StorefrontClient } from "../../shopify/client.js";
import type { StoreConfig } from "../../types/index.js";
import { GET_SHOP_INFO } from "../../shopify/queries.js";

export const storeInfoResource = {
  uri: "shopify://store/info",
  name: "Store Information",
  description: "Store name, description, brand, and contact details",
  mimeType: "application/json",
};

export async function getStoreInfo(
  client: StorefrontClient,
  storeConfig: StoreConfig
) {
  const data = await client.request<Record<string, any>>(GET_SHOP_INFO);
  const shop = data.shop;

  return {
    storeName: storeConfig.displayName || shop?.name,
    description: shop?.description ?? "",
    brand: shop?.brand ?? null,
    contact: {
      email: storeConfig.promptConfig?.supportEmail ?? null,
      phone: storeConfig.promptConfig?.supportPhone ?? null,
    },
    currency: shop?.paymentSettings?.currencyCode ?? "USD",
    domain: storeConfig.shopifyDomain,
  };
}
