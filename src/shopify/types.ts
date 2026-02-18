import {
  type Product,
  type Cart,
  type CartLine,
  type Collection,
  type SearchResult,
  type UserError,
} from "../types/index.js";

// --- Helpers to flatten Shopify edges/nodes pattern ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function flattenEdges(connection: any): any[] {
  return connection?.edges?.map((e: any) => e.node) ?? [];
}

// --- Parse raw Shopify product into our Product type ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseProduct(raw: any): Product {
  return {
    id: raw.id,
    handle: raw.handle,
    title: raw.title,
    description: raw.description ?? "",
    descriptionHtml: raw.descriptionHtml,
    vendor: raw.vendor,
    productType: raw.productType,
    tags: raw.tags ?? [],
    availableForSale: raw.availableForSale ?? false,
    priceRange: {
      minVariantPrice: raw.priceRange?.minVariantPrice,
    },
    featuredImage: raw.featuredImage,
    images: flattenEdges(raw.images),
    variants: flattenEdges(raw.variants).map((v: any) => {
      const { compareAtPrice, ...rest } = v;
      return rest;
    }),
  };
}

// --- Parse raw search response ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseSearchResults(raw: any): SearchResult {
  const search = raw.search;
  return {
    products: flattenEdges(search).map(parseProduct),
    totalCount: search?.totalCount ?? 0,
    hasNextPage: search?.pageInfo?.hasNextPage ?? false,
    endCursor: search?.pageInfo?.endCursor ?? null,
  };
}

// --- Parse products listing (no search, just products query) ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseProductsList(raw: any): SearchResult {
  const products = raw.products;
  return {
    products: flattenEdges(products).map(parseProduct),
    totalCount: flattenEdges(products).length,
    hasNextPage: products?.pageInfo?.hasNextPage ?? false,
    endCursor: products?.pageInfo?.endCursor ?? null,
  };
}

// --- Parse collection ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseCollection(raw: any): Collection {
  return {
    id: raw.id,
    handle: raw.handle,
    title: raw.title,
    description: raw.description ?? "",
    image: raw.image,
    products: raw.products ? flattenEdges(raw.products).map(parseProduct) : [],
  };
}

// --- Parse cart line ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseCartLine(raw: any): CartLine {
  return {
    id: raw.id,
    quantity: raw.quantity,
    merchandise: raw.merchandise,
    cost: raw.cost,
  };
}

// --- Parse cart ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseCart(raw: any): Cart {
  return {
    id: raw.id,
    checkoutUrl: raw.checkoutUrl,
    totalQuantity: raw.totalQuantity,
    cost: raw.cost,
    lines: flattenEdges(raw.lines).map(parseCartLine),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

// --- Parse user errors ---

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseUserErrors(errors: any[] | undefined): UserError[] {
  if (!errors || errors.length === 0) return [];
  return errors.map((e) => ({
    field: e.field ?? null,
    message: e.message,
    code: e.code,
  }));
}
