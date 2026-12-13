const { z } = require('zod');

const MAX_SEATS = 100000;
const text = (label, max) =>
  z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`).max(max);

const hasTwoDecimalsAtMost = (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const details = {
  eventCode: text('Event code', 30).toUpperCase(),
  name: text('Name', 150),
  description: text('Description', 2000),
  venue: text('Venue', 150),
  category: text('Category', 50),
  eventDate: z.string().datetime({ offset: true, message: 'A valid date and time is required' })
    .transform((value) => new Date(value)),
  ticketPrice: z.number().min(0, 'Price cannot be negative').max(1000000)
    .refine(hasTwoDecimalsAtMost, 'Price can have at most 2 decimals'),
  imageUrl: z.string().trim().max(500).url('Image URL is not valid')
    .regex(/^https?:\/\//i, 'Image URL must start with http or https')
    .nullish().or(z.literal('').transform(() => null)),
};

const seats = z.number().int('Seats must be a whole number').min(1).max(MAX_SEATS);

const createEventSchema = z.object({
  ...details,
  eventDate: details.eventDate.refine((date) => date > new Date(), 'Event date must be in the future'),
  totalSeats: seats,
});
const updateEventSchema = z.object(details);
const addSeatsSchema = z.object({ seats });
const idParamSchema = z.object({ id: z.coerce.number().int().positive('Invalid id').max(2147483647) });

const dateFilter = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid date')
  .transform((value) => new Date(value));
const priceFilter = z.coerce.number().min(0);
const term = z.string().trim().max(150).optional();

const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(9),
  includePast: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
});

const searchSchema = listSchema
  .extend({
    name: term,
    venue: term,
    category: term,
    dateFrom: dateFilter.optional(),
    dateTo: dateFilter.optional(),
    minPrice: priceFilter.optional(),
    maxPrice: priceFilter.optional(),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'Minimum price cannot exceed maximum price',
  })
  .refine((q) => !q.dateFrom || !q.dateTo || q.dateFrom <= q.dateTo, {
    message: 'Start date cannot be after end date',
  });

module.exports = {
  listSchema,
  searchSchema, createEventSchema, updateEventSchema, addSeatsSchema, idParamSchema };
