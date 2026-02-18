import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createStorefrontClient } from "../shopify/index.js";
import { seedStoreConfig } from "./mcp.js";
import { randomUUID } from "node:crypto";
import { StoreConfigSchema } from "../types/index.js";

const ValidateCredentialsSchema = z.object({
    shopifyDomain: z.string().min(1),
    storefrontToken: z.string().min(1),
});

const STORE_INFO_QUERY = /* GraphQL */ `
  query {
    shop {
      name
      primaryDomain {
        url
      }
    }
  }
`;

export async function onboardingRoutes(app: FastifyInstance) {
    app.post("/validate-credentials", async (request, reply) => {
        try {
            const { shopifyDomain, storefrontToken } = ValidateCredentialsSchema.parse(request.body);

            const client = createStorefrontClient({ domain: shopifyDomain, token: storefrontToken });

            // Attempt to fetch basic shop info to verify credentials
            const data = await client.request<{ shop: { name: string; primaryDomain: { url: string } } }>(STORE_INFO_QUERY);

            return {
                success: true,
                shopName: data.shop.name,
                primaryDomain: data.shop.primaryDomain.url,
            };
        } catch (err: any) {
            app.log.error(err, "Credential validation failed");
            return reply.status(400).send({
                success: false,
                error: "Invalid credentials",
                message: err.message || "Could not connect to Shopify with the provided domain and token.",
            });
        }
    });

    app.post("/connect-store", async (request, reply) => {
        try {
            const { shopifyDomain, storefrontToken } = ValidateCredentialsSchema.parse(request.body);

            // Attempt to fetch basic shop info to verify credentials one last time
            const client = createStorefrontClient({ domain: shopifyDomain, token: storefrontToken });
            const data = await client.request<{ shop: { name: string } }>(/* GraphQL */ `query { shop { name } }`);

            const storeConfig = StoreConfigSchema.parse({
                id: randomUUID(),
                tenantId: "00000000-0000-0000-0000-000000000000", // Demo tenant
                businessName: data.shop.name,
                displayName: data.shop.name,
                shopifyDomain,
                storefrontToken,
                status: "active",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            });

            seedStoreConfig(storeConfig);

            return {
                success: true,
                storeId: storeConfig.id,
                message: "Store connected and activated in-memory.",
            };
        } catch (err: any) {
            app.log.error(err, "Store connection failed");
            return reply.status(400).send({
                success: false,
                error: "Connection failed",
                message: err.message,
            });
        }
    });
}
