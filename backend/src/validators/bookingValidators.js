const { z } = require('zod');

const bookingSchema = z.object({
  tickets: z
    .number({ required_error: 'Ticket quantity is required', invalid_type_error: 'Ticket quantity must be a number' })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Book at least 1 ticket')
    .max(100000),
});

module.exports = { bookingSchema };
