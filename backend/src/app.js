'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { corsOrigin, trustProxy } = require('./config/env');
const { errorHandler } = require('./middleware/validate');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', trustProxy);
app.use(helmet());
app.use(cors({ origin: corsOrigin }));
app.use(express.json({ limit: '50kb' }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));
app.use((_req, res) => res.status(404).json({ error: 'NOT_FOUND' }));
app.use(errorHandler);

module.exports = app;
