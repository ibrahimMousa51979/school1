import mongoose from "mongoose";

mongoose.set("bufferCommands", false);

export const isDbConnected = () => mongoose.connection.readyState === 1;

export const dbConnection = async () => {
  const uri = process.env.DB_URI || process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MongoDB URI not set — running with database offline (graceful mock fallback enabled).");
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    console.log("Database connected successfully");
    return true;
  } catch (error) {
    console.warn("MongoDB not connected — running with database offline:", error.message);
    return false;
  }
};
