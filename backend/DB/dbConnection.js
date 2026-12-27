import mongoose from "mongoose";

export const dbConnection = async () => {
  try {
    const uri = process.env.DB_URI || "mongodb://127.0.0.1:27017/alrawda-school";
    await mongoose.connect(uri);
    console.log("Database connected successfully");
  } catch (error) {
    console.error("Database connection error:", error.message);
    throw error;
  }
};
