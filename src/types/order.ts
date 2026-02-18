import { z } from 'zod';
import { MoneySchema } from './product.js';

export const FulfillmentStatusSchema = z.enum([
  'UNFULFILLED',
  'PARTIALLY_FULFILLED',
  'FULFILLED',
  'RESTOCKED',
  'PENDING_FULFILLMENT',
  'OPEN',
  'IN_PROGRESS',
  'ON_HOLD',
  'SCHEDULED',
]);
export type FulfillmentStatus = z.infer<typeof FulfillmentStatusSchema>;

export const FinancialStatusSchema = z.enum([
  'PENDING',
  'AUTHORIZED',
  'PARTIALLY_PAID',
  'PAID',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
  'VOIDED',
]);
export type FinancialStatus = z.infer<typeof FinancialStatusSchema>;

export const OrderLineItemSchema = z.object({
  title: z.string(),
  quantity: z.number().int(),
  variant: z
    .object({
      title: z.string(),
      price: MoneySchema,
    })
    .nullable()
    .optional(),
});
export type OrderLineItem = z.infer<typeof OrderLineItemSchema>;

export const OrderSchema = z.object({
  id: z.string(),
  name: z.string(),
  orderNumber: z.number().int(),
  email: z.string().email().optional(),
  processedAt: z.string(),
  fulfillmentStatus: FulfillmentStatusSchema,
  financialStatus: FinancialStatusSchema,
  totalPrice: MoneySchema,
  subtotalPrice: MoneySchema,
  totalShippingPrice: MoneySchema.optional(),
  totalTax: MoneySchema.optional(),
  lineItems: z.array(OrderLineItemSchema).default([]),
  statusUrl: z.string().url().optional(),
  cancelledAt: z.string().nullable().optional(),
  cancelReason: z.string().nullable().optional(),
});
export type Order = z.infer<typeof OrderSchema>;
