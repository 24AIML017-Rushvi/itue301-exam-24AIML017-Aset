import 'dotenv/config';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import Hub from '../models/Hub.js';

export const SEED_HUBS = [
  {
    code: 'BOM-01',
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    capacity: 500,
    isActive: true,
  },
  {
    code: 'DEL-01',
    name: 'Delhi NCR Hub',
    city: 'New Delhi',
    capacity: 600,
    isActive: true,
  },
  {
    code: 'BLR-01',
    name: 'Bengaluru Tech Hub',
    city: 'Bengaluru',
    capacity: 450,
    isActive: true,
  },
];

/**
 * Seeds exactly three courier hubs idempotently using $setOnInsert upsert
 * so running the seed script multiple times never inserts duplicate hubs.
 */
export async function seedHubs() {
  const operations = SEED_HUBS.map((hub) => ({
    updateOne: {
      filter: { code: hub.code },
      update: { $setOnInsert: hub },
      upsert: true,
    },
  }));

  const result = await Hub.bulkWrite(operations);
  const totalHubs = await Hub.countDocuments();

  return {
    inserted: result.upsertedCount || 0,
    matchedExisting: result.matchedCount || 0,
    totalHubs,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  connectDatabase()
    .then(async () => {
      const summary = await seedHubs();
      console.log(
        `Seed complete: ${summary.inserted} inserted, ${summary.matchedExisting} existing, ${summary.totalHubs} total hubs in MongoDB.`
      );
    })
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await disconnectDatabase();
    });
}
