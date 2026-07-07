import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "task_management";

let clientPromise: Promise<MongoClient> | null = null;

export function shouldUseMongoDb() {
  return process.env.NODE_ENV !== "test" && Boolean(uri);
}

export async function getMongoDb() {
  if (!uri) {
    throw new Error("MONGODB_URI is required to use MongoDB.");
  }

  if (!clientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    clientPromise = client.connect();
  }

  const client = await clientPromise;
  return client.db(dbName);
}
