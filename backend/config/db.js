import mongoose from 'mongoose';

const connectDB = async (
  uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/authentication_db'
) => {
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  if (process.env.NODE_ENV !== 'test') {
    console.log(`MongoDB connected: ${conn.connection.host}`);
  }
  return conn;
};

export default connectDB;
