'use strict';

const mongoose = require('mongoose');
const { port, mongoUri } = require('./config/env');
const app = require('./app');

mongoose.set('sanitizeFilter', true); // blocks NoSQL operator injection in query filters

mongoose.connect(mongoUri).then(() => {
  app.listen(port, () => console.log(`API listening on :${port}`));
}).catch((err) => {
  console.error('Failed to connect to MongoDB', err);
  process.exit(1);
});
