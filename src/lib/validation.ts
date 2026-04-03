import { z } from 'zod';

export const EntertainmentSubCategorySchema = z.object({
  type: z.enum(['watching', 'playing', 'social_media', 'other']),
  sport: z.enum(['football', 'tennis', 'other_sports']).optional()
});

export const TimeEntrySchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  category: z.string().min(1),
  entertainmentSub: EntertainmentSubCategorySchema.optional(),
  projectName: z.string().optional(),
  note: z.string().optional(),
  startTime: z.number().int().positive(),
  endTime: z.number().int().positive().optional(),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive()
});

export const CustomCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(30),
  emoji: z.string().min(1).max(4),
  createdAt: z.number().int().positive()
});

export type ValidatedTimeEntry = z.infer<typeof TimeEntrySchema>;
export type ValidatedCustomCategory = z.infer<typeof CustomCategorySchema>;

export function validateEntry(raw: unknown): ValidatedTimeEntry {
  return TimeEntrySchema.parse(raw);
}

export function validateCustomCategory(raw: unknown): ValidatedCustomCategory {
  return CustomCategorySchema.parse(raw);
}

export function safeValidateEntry(raw: unknown): ValidatedTimeEntry | null {
  const result = TimeEntrySchema.safeParse(raw);
  return result.success ? result.data : null;
}
