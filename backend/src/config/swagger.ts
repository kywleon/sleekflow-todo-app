import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SleekFlow TODO API',
      version: '1.0.0',
      description: 'A TODO list API supporting recurring tasks, dependencies, and filtering.',
    },
    servers: [{ url: 'http://localhost:3000', description: 'Local development server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Todo: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            description: { type: 'string', nullable: true },
            dueDate: { type: 'string', format: 'date-time', nullable: true },
            status: { type: 'string', enum: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED'] },
            priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
            recurrenceType: { type: 'string', enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'], nullable: true },
            recurrenceInterval: { type: 'integer', nullable: true },
            userId: { type: 'string', format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts'], // where the JSDoc annotations live
};

export const swaggerSpec = swaggerJsdoc(options);