const dns = require('dns');
const mongoose = require('mongoose');

const connectOnce = async (uri) => {
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
};

/** Connect to MongoDB using MONGO_URI; exit on startup failure. */
module.exports = async () => {
  const uri = process.env.MONGO_URI;
  try {
    await connectOnce(uri);
  } catch (err) {
    // Node c-ares can fall back to loopback DNS on Windows, refusing mongodb+srv SRV queries.
    if (uri && uri.startsWith('mongodb+srv://') && /querySrv/i.test(err.message)) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        return await connectOnce(uri);
      } catch (retryErr) {
        err = retryErr;
      }
    }
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
};
