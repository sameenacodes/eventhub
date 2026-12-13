export const money = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(value);

export const dateTime = (value) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export const hasStarted = (event) => new Date(event.eventDate) <= new Date();

export const CATEGORIES = ['Technology', 'Music', 'Sports', 'Art', 'Business', 'Food'];
