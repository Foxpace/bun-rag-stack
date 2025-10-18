import { z } from "zod";

export const HeartbeatResponseSchema = z.object({
  heartbeat: z.number(),
});

export const ResetResponseSchema = z.object({
  success: z.boolean(),
});

export type HeartbeatResponse = z.infer<typeof HeartbeatResponseSchema>;
export type ResetResponse = z.infer<typeof ResetResponseSchema>;
