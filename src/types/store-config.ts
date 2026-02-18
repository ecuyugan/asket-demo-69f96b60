import { z } from 'zod';

export const ColorSchemeSchema = z.object({
  primary: z.string().default('#000000'),
  secondary: z.string().default('#ffffff'),
  accent: z.string().default('#0070f3'),
  background: z.string().default('#ffffff'),
  text: z.string().default('#000000'),
});
export type ColorScheme = z.infer<typeof ColorSchemeSchema>;

export const PromptSectionsSchema = z.object({
  personality: z.boolean().default(true),
  toolGuidance: z.boolean().default(true),
  scenarios: z.boolean().default(true),
  guardrails: z.boolean().default(true),
  conversationFlow: z.boolean().default(true),
});
export type PromptSections = z.infer<typeof PromptSectionsSchema>;

export const PromptConfigSchema = z.object({
  tone: z
    .enum(['friendly', 'professional', 'casual', 'luxury', 'playful'])
    .default('friendly'),
  writingStyle: z.string().default('concise and helpful'),
  businessType: z.string().default('general retail'),
  persona: z.string().default('shopping assistant'),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().optional(),
  guardrails: z.array(z.string()).default([]),
  customSystemPrompt: z.string().optional(),
  sections: PromptSectionsSchema.default({}),
  enableFollowupInstructions: z.boolean().default(true),
});
export type PromptConfig = z.infer<typeof PromptConfigSchema>;

export const StoreStatusSchema = z.enum([
  'draft',
  'pending_review',
  'approved',
  'active',
  'paused',
  'suspended',
]);
export type StoreStatus = z.infer<typeof StoreStatusSchema>;

export const StoreConfigSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  businessName: z.string().min(1),
  displayName: z.string().min(1),
  shopifyDomain: z.string().min(1),
  storefrontToken: z.string().min(1),
  apiVersion: z.string().default('2025-01'),
  colorScheme: ColorSchemeSchema.default({}),
  promptConfig: PromptConfigSchema.default({}),
  status: StoreStatusSchema.default('draft'),
  version: z.number().int().default(1),
  createdAt: z.string().default(() => new Date().toISOString()),
  updatedAt: z.string().default(() => new Date().toISOString()),
});
export type StoreConfig = z.infer<typeof StoreConfigSchema>;

export const CreateStoreConfigSchema = StoreConfigSchema.omit({
  id: true,
  version: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  apiVersion: true,
  colorScheme: true,
  promptConfig: true,
  status: true,
});
export type CreateStoreConfig = z.infer<typeof CreateStoreConfigSchema>;
