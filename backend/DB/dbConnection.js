import mongoose from "mongoose";

mongoose.set("bufferCommands", false);

const globalCache = globalThis.__alrawdaMongooseCache || {
  promise: null,
  seeded: false,
};
globalThis.__alrawdaMongooseCache = globalCache;

export const isDbConnected = () => mongoose.connection.readyState === 1;

export const dbConnection = async () => {
  if (mongoose.connection.readyState === 1) return true;

  const uri = process.env.DB_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MongoDB URI not set — running with database offline (graceful mock fallback enabled).");
    return false;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 5,
      })
      .then(() => {
        console.log("Database connected successfully");
        return true;
      })
      .catch((error) => {
        globalCache.promise = null;
        console.warn("MongoDB not connected — running with database offline:", error.message);
        return false;
      });
  }

  return globalCache.promise;
};

export const ensureSeeded = async (seeders = []) => {
  if (globalCache.seeded) return;
  const connected = await dbConnection();
  if (!connected) return;
  try {
    for (const seeder of seeders) {
      await seeder();
    }
    globalCache.seeded = true;
  } catch (error) {
    console.warn("Skipping initial seed:", error.message);
  }
};
