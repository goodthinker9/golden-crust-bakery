/**
 * OpenAPI 3.1 description of the public and admin API.
 * Served by the development-only /api/docs route (see routes/docs.ts).
 */

const errorResponse = {
  description: 'Error',
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/Error' },
    },
  },
};

const bearer = [{ bearerAuth: [] }];

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Golden Crust Bakery API',
    version: '1.0.0',
    description:
      'Public storefront endpoints plus the role-aware admin API. ' +
      'Admin routes require a Supabase access token in the Authorization header ' +
      'and are scoped by the caller role and branch assignments.',
  },
  servers: [{ url: 'http://localhost:4000', description: 'Local development' }],
  tags: [
    { name: 'Health' },
    { name: 'Catalogue' },
    { name: 'Orders' },
    { name: 'Content' },
    { name: 'Admin' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          issues: {
            type: 'array',
            items: {
              type: 'object',
              properties: { path: { type: 'string' }, message: { type: 'string' } },
            },
          },
        },
        required: ['error'],
      },
      Branch: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          slug: { type: 'string' },
          address: { type: 'string' },
          phone: { type: 'string', nullable: true },
          opens_at: { type: 'string', example: '07:00' },
          closes_at: { type: 'string', example: '18:00' },
          features: { type: 'array', items: { type: 'string' } },
          is_active: { type: 'boolean' },
        },
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          slug: { type: 'string' },
          description: { type: 'string', nullable: true },
          price: { type: 'number' },
          image_url: { type: 'string', nullable: true },
          allergens: { type: 'array', items: { type: 'string' } },
          tags: { type: 'array', items: { type: 'string' } },
          is_vegan: { type: 'boolean' },
          is_active: { type: 'boolean' },
        },
      },
      OrderItemInput: {
        type: 'object',
        required: ['product_id', 'quantity'],
        properties: {
          product_id: { type: 'string', format: 'uuid' },
          quantity: { type: 'integer', minimum: 1, maximum: 20 },
          customisation: {
            type: 'object',
            additionalProperties: true,
            description: 'Cake only: size, flavour, message',
          },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          status: {
            type: 'string',
            enum: ['pending', 'confirmed', 'ready', 'collected', 'cancelled'],
          },
          type: { type: 'string', enum: ['preorder', 'cake', 'catering'] },
          pickup_time: { type: 'string', format: 'date-time' },
          total: { type: 'number' },
          branch_id: { type: 'string', format: 'uuid' },
        },
      },
      Paginated: {
        type: 'object',
        properties: {
          data: { type: 'array', items: {} },
          total: { type: 'integer' },
          page: { type: 'integer' },
          pageSize: { type: 'integer' },
        },
      },
    },
    parameters: {
      page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
      pageSize: {
        name: 'pageSize',
        in: 'query',
        schema: { type: 'integer', minimum: 1, maximum: 100 },
      },
      branchId: {
        name: 'branch_id',
        in: 'query',
        schema: { type: 'string', format: 'uuid' },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Liveness probe',
        responses: { '200': { description: 'Process is up' } },
      },
    },
    '/health/ready': {
      get: {
        tags: ['Health'],
        summary: 'Readiness probe (pings Supabase)',
        responses: {
          '200': { description: 'Dependencies reachable' },
          '503': { description: 'Supabase unreachable' },
        },
      },
    },
    '/api/branches': {
      get: {
        tags: ['Catalogue'],
        summary: 'List active branches',
        responses: { '200': { description: 'Branches' }, '500': errorResponse },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Catalogue'],
        summary: 'List categories',
        responses: { '200': { description: 'Categories' } },
      },
    },
    '/api/products': {
      get: {
        tags: ['Catalogue'],
        summary: 'List products with optional filters',
        parameters: [
          { name: 'branch_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'category', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'vegan', in: 'query', schema: { type: 'boolean' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          '200': {
            description: 'Products',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { data: { type: 'array', items: { $ref: '#/components/schemas/Product' } } },
                },
              },
            },
          },
        },
      },
    },
    '/api/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List the signed-in customer’s orders',
        security: bearer,
        responses: {
          '200': { description: 'Orders' },
          '401': errorResponse,
        },
      },
      post: {
        tags: ['Orders'],
        summary: 'Create an order (prices and stock validated server-side)',
        security: bearer,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['branch_id', 'type', 'pickup_time', 'items'],
                properties: {
                  branch_id: { type: 'string', format: 'uuid' },
                  type: { type: 'string', enum: ['preorder', 'cake'] },
                  pickup_time: { type: 'string', format: 'date-time' },
                  notes: { type: 'string', maxLength: 500 },
                  items: {
                    type: 'array',
                    minItems: 1,
                    items: { $ref: '#/components/schemas/OrderItemInput' },
                  },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Created order id' },
          '400': errorResponse,
          '409': { description: 'Sold out' },
        },
      },
    },
    '/api/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Get one of the caller’s orders',
        security: bearer,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Order' }, '404': errorResponse },
      },
    },
    '/api/orders/{id}/cancel': {
      post: {
        tags: ['Orders'],
        summary: 'Cancel a pending order and restore stock',
        security: bearer,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Cancelled' },
          '409': { description: 'Not cancellable' },
        },
      },
    },
    '/api/reviews': {
      get: {
        tags: ['Content'],
        summary: 'List approved reviews for a product',
        parameters: [{ name: 'product_id', in: 'query', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Reviews' } },
      },
      post: {
        tags: ['Content'],
        summary: 'Submit a review (starts unapproved)',
        security: bearer,
        responses: { '201': { description: 'Created' }, '401': errorResponse },
      },
    },
    '/api/contact': {
      post: {
        tags: ['Content'],
        summary: 'Send a contact message',
        responses: { '201': { description: 'Stored' }, '400': errorResponse },
      },
    },
    '/api/newsletter': {
      post: {
        tags: ['Content'],
        summary: 'Subscribe to the newsletter',
        responses: { '201': { description: 'Subscribed' }, '400': errorResponse },
      },
    },
    '/api/admin/overview': {
      get: {
        tags: ['Admin'],
        summary: 'Dashboard KPIs for the caller’s branches',
        security: bearer,
        parameters: [
          { name: 'branch_id', in: 'query', schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': { description: 'Overview' },
          '403': { description: 'Branch not assigned to caller' },
        },
      },
    },
    '/api/admin/orders': {
      get: {
        tags: ['Admin'],
        summary: 'Paginated order list with filters and sorting',
        security: bearer,
        parameters: [
          { $ref: '#/components/parameters/page' },
          { $ref: '#/components/parameters/pageSize' },
          { $ref: '#/components/parameters/branchId' },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'sort', in: 'query', schema: { type: 'string' } },
          { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: {
          '200': {
            description: 'Orders',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Paginated' },
              },
            },
          },
          '403': errorResponse,
        },
      },
    },
    '/api/admin/orders/{id}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Advance an order status (validated transition)',
        security: bearer,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['pending', 'confirmed', 'ready', 'collected', 'cancelled'],
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Updated order' },
          '409': { description: 'Invalid transition' },
        },
      },
    },
    '/api/admin/inventory': {
      get: {
        tags: ['Admin'],
        summary: 'Daily bake grid for a branch and date',
        security: bearer,
        parameters: [
          { name: 'branch_id', in: 'query', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: { '200': { description: 'Bake plan' }, '403': errorResponse },
      },
    },
    '/api/admin/inventory/{id}/decrement': {
      post: {
        tags: ['Admin'],
        summary: 'Sell stock atomically (409 when insufficient)',
        security: bearer,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['qty'],
                properties: { qty: { type: 'integer', minimum: 1, maximum: 1000 } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Updated inventory row' },
          '409': { description: 'Not enough stock' },
        },
      },
    },
    '/api/admin/reports': {
      get: {
        tags: ['Admin'],
        summary: 'Sales report for a date range',
        security: bearer,
        parameters: [
          { name: 'from', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          { $ref: '#/components/parameters/branchId' },
        ],
        responses: { '200': { description: 'Report' }, '403': errorResponse },
      },
    },
    '/api/admin/audit': {
      get: {
        tags: ['Admin'],
        summary: 'Audit log (super_admin only)',
        security: bearer,
        responses: {
          '200': { description: 'Audit entries' },
          '403': { description: 'Not a super_admin' },
        },
      },
    },
  },
} as const;
