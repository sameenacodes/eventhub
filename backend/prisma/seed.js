require('dotenv').config({ quiet: true });
const prisma = require('../src/config/prisma');
const seedAdmin = require('../src/services/seedAdmin');

const inDays = (days) => {
  const date = new Date(Date.now() + days * 86400000);
  date.setUTCHours(12, 30, 0, 0); // 6:00 PM IST
  return date;
};

const samples = [
  ['TECH-101', 'React India Summit', 'Talks and workshops on modern React.', 'Chennai Trade Centre', 'Technology', 21, 1499, 200, '1540575467063-178a50c2df87'],
  ['MUS-201', 'Indie Music Night', 'Live independent bands under one roof.', 'Phoenix Arena, Chennai', 'Music', 12, 799, 150, '1470229722913-7c0e2dbbafd3'],
  ['SPT-301', 'Marina Sunrise Run', 'A 10K community run along the beach.', 'Marina Beach, Chennai', 'Sports', 35, 299, 500, '1452626038306-9aae5e071dd3'],
  ['ART-401', 'Madurai Art Walk', 'Guided walk through local art and craft.', 'Gandhi Museum, Madurai', 'Art', 18, 199, 40, '1460661419201-fd4cecdf8a8b'],
  ['BIZ-501', 'Startup Pitch Day', 'Founders pitch to mentors and investors.', 'CODISSIA, Coimbatore', 'Business', 48, 499, 120, '1475721027785-f74eccf877e2'],
  ['FOOD-601', 'Southern Food Festival', 'Regional dishes from across South India.', 'Island Grounds, Chennai', 'Food', 27, 149, 300, '1555939594-58d7cb561ad1'],
];

async function main() {
  await seedAdmin(process.env);

  for (const [eventCode, name, description, venue, category, days, ticketPrice, seats, photo] of samples) {
    await prisma.event.upsert({
      where: { eventCode },
      update: {},
      create: {
        eventCode, name, description, venue, category, ticketPrice,
        eventDate: inDays(days), totalSeats: seats, availableSeats: seats,
        imageUrl: `https://images.unsplash.com/photo-${photo}?w=800&q=70`,
      },
    });
  }
  console.log('Seeded the admin account and sample events.');
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
