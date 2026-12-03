import Redis from 'ioredis';
import { config } from './env.js';

let redisClient = null;
let isRedisAvailable = false;

export const createRedisClient = (customOptions = {}) => {
  const options = {
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password,
    maxRetriesPerRequest: null, // Required by BullMQ
    enableReadyCheck: false,
    retryStrategy(times) {
      const delay = Math.min(times * 100, 3000);
      return delay;
    },
    ...customOptions,
  };

  const client = new Redis(options);

  client.on('connect', () => {
    isRedisAvailable = true;
    console.log('[Redis] Client connected');
  });

  client.on('error', (err) => {
    // Suppress spammy connection error logs in dev if redis server is offline
    console.warn(`[Redis] Connection warning: ${err.message}`);
  });

  return client;
};

export const getRedisClient = () => {
  if (!redisClient) {
    redisClient = createRedisClient();
  }
  return redisClient;
};

export const getRedisStatus = () => isRedisAvailable;
