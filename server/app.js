require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');

const app = express();

// Allow CDN scripts/fonts used by the AngularJS + Bootstrap frontend.
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '100kb' }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/courts', require('./routes/courtRoutes'));
app.use('/api/owner', require('./routes/ownerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

app.use(express.static(path.join(__dirname, '..', 'client')));
app.use(require('./middleware/errorHandler'));

if (require.main === module) {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error('Missing required environment variables: MONGO_URI and JWT_SECRET must be set.');
    process.exit(1);
  }
  connectDB();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`CourtMate running on http://localhost:${PORT}`));
}

module.exports = app;
