import { z } from 'zod';
import { StoreStatusSchema } from './store-config.js';

export const ShopifyStoreCreatedEvent = z.object({
  storeId: z.string().uuid(),
  tenantId: z.string().uuid(),
  businessName: z.string(),
  shopifyDomain: z.string(),
  status: StoreStatusSchema,
  createdAt: z.string().default(() => new Date().toISOString()),
});
export type ShopifyStoreCreatedEvent = z.infer<typeof ShopifyStoreCreatedEvent>;

export const ShopifyStoreApprovedEvent = z.object({
  storeId: z.string().uuid(),
  approvedBy: z.string().optional(),
  approvedAt: z.string().default(() => new Date().toISOString()),
});
export type ShopifyStoreApprovedEvent = z.infer<
  typeof ShopifyStoreApprovedEvent
>;

export const ShopifyStoreUpdatedEvent = z.object({
  storeId: z.string().uuid(),
  version: z.number().int(),
  changes: z.record(z.string(), z.unknown()),
  updatedAt: z.string().default(() => new Date().toISOString()),
});
export type ShopifyStoreUpdatedEvent = z.infer<typeof ShopifyStoreUpdatedEvent>;

export const ShopifyStorePausedEvent = z.object({
  storeId: z.string().uuid(),
  reason: z.string().optional(),
  pausedAt: z.string().default(() => new Date().toISOString()),
});
export type ShopifyStorePausedEvent = z.infer<typeof ShopifyStorePausedEvent>;

export const ShopifyWebhookEvent = z.object({
  storeId: z.string().uuid(),
  topic: z.string(),
  payload: z.unknown(),
  receivedAt: z.string().default(() => new Date().toISOString()),
});
export type ShopifyWebhookEvent = z.infer<typeof ShopifyWebhookEvent>;
