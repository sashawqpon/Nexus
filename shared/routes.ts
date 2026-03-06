import { z } from 'zod';
import { insertConversationSchema, insertMessageSchema, conversations, messages } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  rateLimit: z.object({
    message: z.string(),
  }),
};

export const api = {
  conversations: {
    list: {
      method: 'GET' as const,
      path: '/api/conversations' as const,
      responses: {
        200: z.array(z.custom<typeof conversations.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/conversations/:id' as const,
      responses: {
        200: z.custom<typeof conversations.$inferSelect & { messages: typeof messages.$inferSelect[] }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/conversations' as const,
      input: z.object({ title: z.string().optional() }),
      responses: {
        201: z.custom<typeof conversations.$inferSelect>(),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/conversations/:id' as const,
      input: z.object({ title: z.string() }),
      responses: {
        200: z.custom<typeof conversations.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/conversations/:id' as const,
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  messages: {
    create: {
      method: 'POST' as const,
      path: '/api/conversations/:id/messages' as const,
      input: z.object({ 
        content: z.string(),
        adminKey: z.string().optional()
      }),
      responses: {
        // SSE stream response for 200
        403: errorSchemas.rateLimit,
        404: errorSchemas.notFound,
      },
    },
  },
  usage: {
    get: {
      method: 'GET' as const,
      path: '/api/usage' as const,
      responses: {
        200: z.object({
          used: z.number(),
          limit: z.number(),
          isUnlimited: z.boolean(),
          isAdmin: z.boolean()
        }),
      }
    }
  },
  admin: {
    users: {
      list: {
        method: 'GET' as const,
        path: '/api/admin/users' as const,
        responses: {
          200: z.array(z.custom<User>()),
          403: errorSchemas.internal,
        }
      },
      update: {
        method: 'PATCH' as const,
        path: '/api/admin/users/:id' as const,
        input: z.object({
          role: z.string().optional(),
          usageLimit: z.number().optional(),
        }),
        responses: {
          200: z.custom<User>(),
          403: errorSchemas.internal,
          404: errorSchemas.notFound,
        }
      },
      delete: {
        method: 'DELETE' as const,
        path: '/api/admin/users/:id' as const,
        responses: {
          204: z.void(),
          403: errorSchemas.internal,
          404: errorSchemas.notFound,
        }
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
