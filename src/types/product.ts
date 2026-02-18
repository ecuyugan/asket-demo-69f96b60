import { z } from 'zod';

export const MoneySchema = z.object({
  amount: z.string(),
  currencyCode: z.string(),
});
export type Money = z.infer<typeof MoneySchema>;

export const ImageSchema = z.object({
  url: z.string().url(),
  altText: z.string().nullable().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});
export type Image = z.infer<typeof ImageSchema>;

export const ProductVariantSchema = z.object({
  id: z.string(),
  title: z.string(),
  availableForSale: z.boolean(),
  quantityAvailable: z.number().nullable().optional(),
  price: MoneySchema,
  selectedOptions: z.array(z.object({ name: z.string(), value: z.string() })),
  image: ImageSchema.nullable().optional(),
});
export type ProductVariant = z.infer<typeof ProductVariantSchema>;

export const ProductSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  description: z.string(),
  descriptionHtml: z.string().optional(),
  vendor: z.string().optional(),
  productType: z.string().optional(),
  tags: z.array(z.string()).default([]),
  availableForSale: z.boolean(),
  priceRange: z.object({
    minVariantPrice: MoneySchema,
  }),
  images: z.array(ImageSchema).default([]),
  variants: z.array(ProductVariantSchema).default([]),
  featuredImage: ImageSchema.nullable().optional(),
});
export type Product = z.infer<typeof ProductSchema>;

export const CollectionSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  description: z.string(),
  image: ImageSchema.nullable().optional(),
  products: z.array(ProductSchema).default([]),
});
export type Collection = z.infer<typeof CollectionSchema>;

export const SearchResultSchema = z.object({
  products: z.array(ProductSchema),
  totalCount: z.number(),
  hasNextPage: z.boolean(),
  endCursor: z.string().nullable().optional(),
});
export type SearchResult = z.infer<typeof SearchResultSchema>;
