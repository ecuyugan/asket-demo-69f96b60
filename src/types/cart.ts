import { z } from 'zod';
import { MoneySchema, ImageSchema } from './product.js';

export const CartLineSchema = z.object({
  id: z.string(),
  quantity: z.number().int().min(0),
  merchandise: z.object({
    id: z.string(),
    title: z.string(),
    product: z.object({
      title: z.string(),
      handle: z.string(),
    }),
    price: MoneySchema,
    image: ImageSchema.nullable().optional(),
    selectedOptions: z.array(z.object({ name: z.string(), value: z.string() })),
  }),
  cost: z.object({
    totalAmount: MoneySchema,
    amountPerQuantity: MoneySchema,
    compareAtAmountPerQuantity: MoneySchema.nullable().optional(),
  }),
});
export type CartLine = z.infer<typeof CartLineSchema>;

export const CartSchema = z.object({
  id: z.string(),
  checkoutUrl: z.string().url(),
  totalQuantity: z.number().int(),
  cost: z.object({
    subtotalAmount: MoneySchema,
    totalAmount: MoneySchema,
    totalTaxAmount: MoneySchema.nullable().optional(),
  }),
  lines: z.array(CartLineSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Cart = z.infer<typeof CartSchema>;

export const UserErrorSchema = z.object({
  field: z.array(z.string()).nullable().optional(),
  message: z.string(),
  code: z.string().optional(),
});
export type UserError = z.infer<typeof UserErrorSchema>;
