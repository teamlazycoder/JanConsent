const { createClient } = require('redis');
const logger = require('../utils/logger');

let redisClient;
let connectionAttempted = false;

async function connectRedis() {
  // Only try to connect once
  if (connectionAttempted) {
    return redisClient;
  }
  
  connectionAttempted = true;
  
  try {
    redisClient = createClient({ 
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      // Add socket configuration to control reconnection
      socket: {
        reconnectStrategy: (retries) => {
          // Stop retrying after 3 attempts
          if (retries >= 3) {
            logger.warn('Redis connection failed after multiple attempts - continuing without Redis');
            return false; // This stops reconnection attempts
          }
          // Exponential backoff: 100ms, 200ms, 400ms
          return Math.min(retries * 100, 1000);
        }
      }
    });
    
    // Handle connection errors without spamming
    redisClient.on('error', (err) => {
      if (err.code === 'ECONNREFUSED') {
        // Only log once, not repeatedly
        if (!redisClient._errorLogged) {
          logger.warn('Redis server not running - continuing without cache');
          redisClient._errorLogged = true;
        }
      } else {
        logger.error('Redis error:', err.message);
      }
    });
    
    // Handle successful connection
    redisClient.on('connect', () => {
      logger.info('Redis connected successfully');
    });
    
    await redisClient.connect();
  } catch (err) {
    logger.warn('Redis connection failed — running without cache:', err.message);
    redisClient = null;
  }
  
  return redisClient;
}

function getRedis() {
  return redisClient;
}

// Optional: Add a function to check if Redis is available
function isRedisAvailable() {
  return redisClient && redisClient.isReady;
}

module.exports = { connectRedis, getRedis, isRedisAvailable };