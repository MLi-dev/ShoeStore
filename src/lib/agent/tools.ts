import type Anthropic from '@anthropic-ai/sdk'

export const AGENT_TOOLS: Anthropic.Tool[] = [
  {
    name: 'search_products',
    description: 'Search for shoes and accessories in the SoleStore catalog by keyword or category.',
    input_schema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query (name, brand, description, tags)' },
        category: {
          type: 'string',
          enum: ['running', 'casual', 'basketball', 'hiking', 'formal', 'accessories'],
          description: 'Optional category filter',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_product',
    description: 'Get full details for a specific product including available sizes and stock.',
    input_schema: {
      type: 'object',
      properties: {
        product_id: { type: 'string', description: 'The product ID' },
      },
      required: ['product_id'],
    },
  },
  {
    name: 'get_cart',
    description: "Get the current user's shopping cart contents.",
    input_schema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'add_to_cart',
    description:
      'Add a product in a specific size to the cart. Always confirm size with the user before calling.',
    input_schema: {
      type: 'object',
      properties: {
        product_id: { type: 'string', description: 'The product ID' },
        size: { type: 'string', description: 'Shoe size (e.g. "9", "10", "10.5", "11")' },
        quantity: { type: 'number', description: 'Number of items to add (default: 1)' },
      },
      required: ['product_id', 'size'],
    },
  },
  {
    name: 'remove_from_cart',
    description: 'Remove a specific item from the cart using its cart item ID.',
    input_schema: {
      type: 'object',
      properties: {
        item_id: { type: 'string', description: 'The cart item ID (from get_cart)' },
      },
      required: ['item_id'],
    },
  },
  {
    name: 'get_orders',
    description: "Get the current user's order history.",
    input_schema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_order',
    description: 'Get full details for a specific order.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'The order ID' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'cancel_order',
    description:
      'Cancel an order. Only works for orders with status: placed, paid, or processing.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'The order ID to cancel' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'return_order',
    description: 'Initiate a return for a shipped order.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: { type: 'string', description: 'The order ID to return' },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'create_support_ticket',
    description: 'Create a support ticket for the current user.',
    input_schema: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Brief subject line' },
        message: { type: 'string', description: 'Detailed message body' },
      },
      required: ['subject', 'message'],
    },
  },
]
