import mongoose from "mongoose";

export async function runInTransaction(work) {
  try {
    return await mongoose.connection.transaction(work);
  } catch (error) {
    if (error.code === 20 && error.message.includes("Transaction numbers")) {
      throw Object.assign(new Error("Session credits require MongoDB Atlas or a MongoDB replica set."), {
        statusCode: 503,
      });
    }
    throw error;
  }
}
