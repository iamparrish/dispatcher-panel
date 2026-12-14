import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';

const app = createApp();
const server = http.createServer(app);

export const io = new SocketIOServer(server, {
  cors: {
    origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  },
});

app.set('io', io);

io.on('connection', (socket) => {
  logger.info('Socket client connected', { socketId: socket.id });
  socket.emit('system:connected', {
    status: 'connected',
    serverTime: new Date().toISOString(),
  });

  socket.on('disconnect', () => {
    logger.info('Socket client disconnected', { socketId: socket.id });
  });
});

async function start() {
  try {
    await prisma.$connect();
    server.listen(env.PORT, () => {
      logger.info(`Dispatcher Panel API listening on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start server', err);
    process.exit(1);
  }
}

start();
