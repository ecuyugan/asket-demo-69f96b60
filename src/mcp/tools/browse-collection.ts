import { z } from "zod";
import type { StorefrontClient } from "../../shopify/client.js";
import { BROWSE_COLLECTION, LIST_COLLECTIONS } from "../../shopify/queries.js";
import { parseCollection, flattenEdges } from "../../shopify/types.js";

export const browseCollectionInput = z.object({
  handle: z.string().describe("Collection handle, e.g. 'summer-sale'"),
  limit: z.number().int().min(1).max(20).default(10).describe("Number of products"),
  cursor: z.string().optional().describe("Pagination cursor"),
  sortKey: z
    .enum(["BEST_SELLING", "CREATED", "PRICE", "TITLE", "COLLECTION_DEFAULT"])
    .default("BEST_SELLING")
    .describe("Sort order"),
  reverse: z.boolean().default(false).describe("Reverse sort order"),
});

export const browseCollectionDef = {
  name: "browse_collection",
  description:
    "Browse products in a specific collection. Supports sorting by best selling, price, title, or creation date. Use 'list_collections' first if unsure of the collection handle.",
  inputSchema: {
    type: "object" as const,
    properties: {
      handle: { type: "string", description: "Collection handle" },
      limit: { type: "number", description: "Number of products (1-20, default 10)" },
      cursor: { type: "string", description: "Pagination cursor" },
      sortKey: {
        type: "string",
        enum: ["BEST_SELLING", "CREATED", "PRICE", "TITLE", "COLLECTION_DEFAULT"],
        description: "Sort order",
      },
      reverse: { type: "boolean", description: "Reverse sort order" },
    },
    required: ["handle"],
  },
};

export async function browseCollection(
  client: StorefrontClient,
  input: z.infer<typeof browseCollectionInput>
) {
  const parsed = browseCollectionInput.parse(input);
  const data = await client.request<Record<string, any>>(BROWSE_COLLECTION, {
    handle: parsed.handle,
    first: parsed.limit,
    after: parsed.cursor,
    sortKey: parsed.sortKey,
    reverse: parsed.reverse,
  });

  if (!data.collection) {
    // Fall back to listing available collections
    const allData = await client.request<Record<string, any>>(LIST_COLLECTIONS, { first: 20 });
    const collections = flattenEdges(allData.collections).map((c: any) => ({
      handle: c.handle,
      title: c.title,
    }));
    return {
      source: "storefront_api" as const,
      error: `Collection "${parsed.handle}" not found`,
      availableCollections: collections,
    };
  }

  const collection = parseCollection(data.collection);
  return {
    source: "storefront_api" as const,
    collection: {
      ...collection,
      hasNextPage: data.collection.products?.pageInfo?.hasNextPage ?? false,
      endCursor: data.collection.products?.pageInfo?.endCursor ?? null,
    },
  };
}
