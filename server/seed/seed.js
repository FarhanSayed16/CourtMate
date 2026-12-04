require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Court = require('../models/Court');
const Booking = require('../models/Booking');

const formatOffsetDate = (daysOffset) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** Insert starter demo data when DB is empty (or wipe & re-seed when reset=true). */
async function seedData({ reset = false } = {}) {
  if (!reset) {
    const [existingUsers, existingCourts] = await Promise.all([
      User.countDocuments(),
      Court.countDocuments()
    ]);
    if (existingUsers > 0 || existingCourts > 0) {
      await Promise.all([User.syncIndexes(), Court.syncIndexes(), Booking.syncIndexes()]);
      return { skipped: true, users: existingUsers, courts: existingCourts };
    }
  }

  await Promise.all([
    User.deleteMany({}),
    Court.deleteMany({}),
    Booking.deleteMany({})
  ]);
  await Promise.all([User.syncIndexes(), Court.syncIndexes(), Booking.syncIndexes()]);

  const passwordHash = await bcrypt.hash('Password123', 10);

  const users = await User.insertMany([
    { name: 'Platform Admin', email: 'admin@courtmate.com', passwordHash, phone: '9800000001', role: 'admin', status: 'active' },
    { name: 'Arjun Verma', email: 'owner@courtmate.com', passwordHash, phone: '9811111101', role: 'owner', status: 'active' },
    { name: 'Neha Kulkarni', email: 'owner2@courtmate.com', passwordHash, phone: '9811111102', role: 'owner', status: 'active' },
    { name: 'Rohan Desai', email: 'pending.owner@courtmate.com', passwordHash, phone: '9811111103', role: 'owner', status: 'pending' },
    { name: 'Rahul Mehta', email: 'player@courtmate.com', passwordHash, phone: '9876543210', role: 'player', status: 'active' },
    { name: 'Priya Nair', email: 'player2@courtmate.com', passwordHash, phone: '9876543211', role: 'player', status: 'active' },
    { name: 'Kabir Sharma', email: 'player3@courtmate.com', passwordHash, phone: '9876543212', role: 'player', status: 'active' }
  ]);

  const [, owner1, owner2, , player1, player2] = users;

  const courts = await Court.insertMany([
    {
      owner: owner1._id,
      name: 'Pro Wooden Court 1',
      sport: 'Badminton',
      venueName: 'Smash Arena',
      address: '14 Indiranagar 100ft Road',
      city: 'Bengaluru',
      description: 'BWF-grade maple wood flooring with anti-glare LED overhead lights and cushioned sub-floor.',
      amenities: ['Parking', 'Floodlights', 'Drinking Water', 'Changing Room', 'Equipment Rental'],
      image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 600,
      openTime: '06:00',
      closeTime: '22:00',
      slotDuration: 60,
      isActive: true
    },
    {
      owner: owner1._id,
      name: 'Synthetic Court B',
      sport: 'Badminton',
      venueName: 'Smash Arena',
      address: '14 Indiranagar 100ft Road',
      city: 'Bengaluru',
      description: 'Tournament PVC mat surface ideal for doubles practice and weekend leagues.',
      amenities: ['Parking', 'Floodlights', 'Drinking Water', 'Washrooms'],
      image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 500,
      openTime: '06:00',
      closeTime: '22:00',
      slotDuration: 60,
      isActive: true
    },
    {
      owner: owner1._id,
      name: '5v5 FIFA Turf Alpha',
      sport: 'Football',
      venueName: 'KickOff Turf Park',
      address: '88 Koramangala 4th Block',
      city: 'Bengaluru',
      description: '50mm shock-absorbing FIFA-approved turf with high perimeter netting and scoreboard.',
      amenities: ['Parking', 'Floodlights', 'Drinking Water', 'First Aid', 'Washrooms'],
      image: 'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 1400,
      openTime: '06:00',
      closeTime: '23:00',
      slotDuration: 60,
      isActive: true
    },
    {
      owner: owner1._id,
      name: 'Center Clay Court',
      sport: 'Tennis',
      venueName: 'Ace Tennis Club',
      address: '22 Jayanagar East End',
      city: 'Bengaluru',
      description: 'Well-rolled outdoor clay court shaded by trees with seating pavilion.',
      amenities: ['Parking', 'Drinking Water', 'Changing Room', 'Washrooms'],
      image: 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 800,
      openTime: '06:00',
      closeTime: '20:00',
      slotDuration: 60,
      isActive: true
    },
    {
      owner: owner2._id,
      name: 'Box Cricket Arena 1',
      sport: 'Cricket',
      venueName: 'Pavilion Sports Hub',
      address: '45 Linking Road, Bandra West',
      city: 'Mumbai',
      description: 'Enclosed high-roof astro-turf box cricket arena with bright floodlights and bowling mat.',
      amenities: ['Parking', 'Floodlights', 'Drinking Water', 'Equipment Rental', 'First Aid'],
      image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 1200,
      openTime: '07:00',
      closeTime: '23:00',
      slotDuration: 60,
      isActive: true
    },
    {
      owner: owner2._id,
      name: 'Hardwood Full Court',
      sport: 'Basketball',
      venueName: 'Pavilion Sports Hub',
      address: '45 Linking Road, Bandra West',
      city: 'Mumbai',
      description: 'Indoor spring-loaded maple court with regulation tempered-glass backboards.',
      amenities: ['Parking', 'Floodlights', 'Changing Room', 'Washrooms', 'Drinking Water'],
      image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 1000,
      openTime: '06:00',
      closeTime: '22:00',
      slotDuration: 60,
      isActive: true
    },
    {
      owner: owner2._id,
      name: 'Glass-Back Squash Pod',
      sport: 'Squash',
      venueName: 'Metro Racquet Club',
      address: '19 Koregaon Park Lane 6',
      city: 'Pune',
      description: 'Air-conditioned glass-back squash court with sprung beechwood floor.',
      amenities: ['Parking', 'Changing Room', 'Washrooms', 'Equipment Rental'],
      image: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 700,
      openTime: '06:00',
      closeTime: '22:00',
      slotDuration: 60,
      isActive: true
    },
    {
      owner: owner2._id,
      name: 'ITTF Pro Table Zone',
      sport: 'Table Tennis',
      venueName: 'Metro Racquet Club',
      address: '19 Koregaon Park Lane 6',
      city: 'Pune',
      description: 'Competition-grade 25mm Stag tables with anti-slip red tournament flooring.',
      amenities: ['Parking', 'Drinking Water', 'Equipment Rental'],
      image: 'https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 350,
      openTime: '07:00',
      closeTime: '21:00',
      slotDuration: 30,
      isActive: true
    },
    {
      owner: owner2._id,
      name: 'Rooftop Futsal Pitch',
      sport: 'Football',
      venueName: 'Skyline Turf',
      address: '101 Baner High Street',
      city: 'Pune',
      description: 'Open-air rooftop 5-a-side turf overlooking the city skyline.',
      amenities: ['Floodlights', 'Drinking Water', 'Washrooms'],
      image: 'https://images.unsplash.com/photo-1518604666860-9ed391f76460?auto=format&fit=crop&w=900&q=80',
      pricePerHour: 1100,
      openTime: '06:00',
      closeTime: '22:00',
      slotDuration: 60,
      isActive: true
    }
  ]);

  const pastDate = formatOffsetDate(-2);
  const tomorrow = formatOffsetDate(1);
  const dayAfter = formatOffsetDate(2);

  await Booking.insertMany([
    {
      player: player1._id,
      court: courts[0]._id,
      owner: owner1._id,
      courtName: courts[0].name,
      venueName: courts[0].venueName,
      city: courts[0].city,
      sport: courts[0].sport,
      date: pastDate,
      startTime: '18:00',
      endTime: '19:00',
      price: 600,
      status: 'confirmed'
    },
    {
      player: player2._id,
      court: courts[2]._id,
      owner: owner1._id,
      courtName: courts[2].name,
      venueName: courts[2].venueName,
      city: courts[2].city,
      sport: courts[2].sport,
      date: pastDate,
      startTime: '20:00',
      endTime: '21:00',
      price: 1400,
      status: 'confirmed'
    },
    {
      player: player1._id,
      court: courts[0]._id,
      owner: owner1._id,
      courtName: courts[0].name,
      venueName: courts[0].venueName,
      city: courts[0].city,
      sport: courts[0].sport,
      date: tomorrow,
      startTime: '19:00',
      endTime: '20:00',
      price: 600,
      status: 'confirmed'
    },
    {
      player: player2._id,
      court: courts[4]._id,
      owner: owner2._id,
      courtName: courts[4].name,
      venueName: courts[4].venueName,
      city: courts[4].city,
      sport: courts[4].sport,
      date: dayAfter,
      startTime: '18:00',
      endTime: '19:00',
      price: 1200,
      status: 'confirmed'
    },
    {
      player: player1._id,
      court: courts[7]._id,
      owner: owner2._id,
      courtName: courts[7].name,
      venueName: courts[7].venueName,
      city: courts[7].city,
      sport: courts[7].sport,
      date: tomorrow,
      startTime: '17:00',
      endTime: '17:30',
      price: 175,
      status: 'cancelled'
    }
  ]);

  return { users: users.length, courts: courts.length, bookings: 5 };
}

module.exports = { seedData };

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  connectDB()
    .then(() => seedData({ reset }))
    .then((summary) => {
      if (summary.skipped) {
        console.log('Seed skipped (permanent Atlas data preserved). Pass --reset to re-seed:', summary);
      } else {
        console.log('Seed completed:', summary);
      }
      return mongoose.disconnect();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
