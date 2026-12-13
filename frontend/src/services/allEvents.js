import { api } from './api';

// The dashboard totals need every event, so this walks all the pages.
export async function fetchAllEvents() {
  const events = [];
  let page = 1;
  let totalPages = 1;
  do {
    const data = await api.events({ includePast: true, limit: 100, page });
    events.push(...data.events);
    totalPages = data.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);
  return events;
}
