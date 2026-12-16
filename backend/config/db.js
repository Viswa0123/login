import mongoose from 'mongoose';

const connectDB = async (uri = process.env.MONGODB_URI) => {
  if (!uri || uri === 'your_mongodb_atlas_connection_string') {
    throw new Error(
      'MONGODB_URI is not configured. Set your MongoDB Atlas connection string in backend/.env.'
    );
  }

  if (
    process.env.NODE_ENV !== 'test' &&
    /^mongodb:\/\/(127\.0\.0\.1|localhost)/i.test(uri)
  ) {
    throw new Error(
      'Local MongoDB URIs are disabled. Please configure a MongoDB Atlas connection string (mongodb+srv://...) in backend/.env.'
    );
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`MongoDB Atlas connected: ${conn.connection.host}/${conn.connection.name}`);
  }

  return conn;
};

export default connectDB;
