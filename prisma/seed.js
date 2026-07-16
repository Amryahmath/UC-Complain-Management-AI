import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const DEPARTMENTS = [
  { name: 'Public Health', username: 'public_health', description: 'Sanitation, food safety, and public health hazards.' },
  { name: 'Engineering', username: 'engineering', description: 'Public works, structures, and municipal buildings.' },
  { name: 'Waste Management', username: 'waste_management', description: 'Garbage collection, dumping, and street cleaning.' },
  { name: 'Roads', username: 'roads', description: 'Road surfaces, potholes, footpaths, and traffic works.' },
  { name: 'Water Supply', username: 'water_supply', description: 'Water lines, leaks, drainage, and supply interruptions.' },
  { name: 'Street Lighting', username: 'street_lighting', description: 'Street lamps, electrical poles, and public lighting.' },
];

const GALLERY = [
  { title: 'Kinniya Main Road', category: 'Roads', url: '/placeholders/gallery-roads.svg', sortOrder: 1 },
  { title: 'Town Park', category: 'Parks', url: '/placeholders/gallery-parks.svg', sortOrder: 2 },
  { title: 'Garbage Collection Drive', category: 'Waste', url: '/placeholders/gallery-waste.svg', sortOrder: 3 },
  { title: 'Water Supply Project', category: 'Water', url: '/placeholders/gallery-water.svg', sortOrder: 4 },
  { title: 'Council Building', category: 'Buildings', url: '/placeholders/gallery-buildings.svg', sortOrder: 5 },
  { title: 'Kinniya Beach', category: 'Beach', url: '/placeholders/gallery-beach.svg', sortOrder: 6 },
  { title: 'Kinniya Town', category: 'Town', url: '/placeholders/gallery-town.svg', sortOrder: 7 },
];

const REVIEWS = [
  { name: 'Fathima Rizana', rating: 5, message: 'Reported a broken street light near the bridge and it was fixed within two days. The tracking page kept me updated the whole time.' },
  { name: 'Mohamed Aslam', rating: 5, message: 'Garbage was piling up on our lane for weeks. One complaint through the portal and the Waste Management team cleared it the next morning.' },
  { name: 'Kumari Perera', rating: 4, message: 'Very easy to use, even for someone who is not good with computers. I liked being able to attach a photo of the water leak.' },
  { name: 'Ahamed Nazeer', rating: 5, message: 'The status timeline is excellent. I could see exactly which officer was handling my road complaint.' },
  { name: 'Sithara Jayawardena', rating: 4, message: 'Submitted a drainage complaint during the rains and got a response the same day. A big improvement over visiting the office.' },
  { name: 'Rizwan Hameed', rating: 5, message: 'Transparent and fast. This is what local government service should look like.' },
];

const SETTINGS = [
  { key: 'site.name', value: 'Urban Council Kinniya' },
  { key: 'site.address', value: 'Urban Council Kinniya, Main Street, Kinniya, Trincomalee, Sri Lanka' },
  { key: 'site.phone', value: '+94 26 223 6234' },
  { key: 'site.email', value: 'info@uckinniya.lk' },
  { key: 'site.hours', value: 'Monday to Friday, 8:30 AM to 4:15 PM' },
  { key: 'complaints.autoAssign', value: 'true' },
];

async function main() {
  const email = (process.env.SUPER_ADMIN_EMAIL || 'admin@uckinniya.lk').toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || 'ChangeMe123!';
  const name = process.env.SUPER_ADMIN_NAME || 'UC Kinniya Administrator';

  // The first Super Admin cannot register through the API, so it is seeded here.
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash: await bcrypt.hash(password, 12), role: 'SUPER_ADMIN' },
  });
  console.log(`Super Admin ready: ${admin.email}`);

  const departmentPassword = process.env.SEED_DEPARTMENT_PASSWORD || 'Department@123';
  const departmentHash = await bcrypt.hash(departmentPassword, 12);

  for (const dept of DEPARTMENTS) {
    await prisma.department.upsert({
      where: { username: dept.username },
      update: { description: dept.description },
      create: {
        ...dept,
        email: `${dept.username}@uckinniya.lk`,
        passwordHash: departmentHash,
      },
    });
  }
  console.log(`${DEPARTMENTS.length} departments ready (shared seed password: ${departmentPassword})`);

  for (const item of GALLERY) {
    const existing = await prisma.gallery.findFirst({ where: { title: item.title } });
    if (!existing) await prisma.gallery.create({ data: item });
  }

  for (const review of REVIEWS) {
    const existing = await prisma.review.findFirst({ where: { name: review.name, message: review.message } });
    if (!existing) await prisma.review.create({ data: review });
  }

  for (const setting of SETTINGS) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log('Seed complete. Change the seeded passwords before going live.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
