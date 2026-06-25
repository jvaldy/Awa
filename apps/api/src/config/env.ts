export const env = {
  appEnv: process.env.APP_ENV ?? 'local',
  apiPort: Number(process.env.API_PORT ?? 3001),
  databaseUrl: process.env.DATABASE_URL ?? '',
  redisUrl: process.env.REDIS_URL ?? '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? '',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
  mediaStorageDriver: process.env.MEDIA_STORAGE_DRIVER ?? 'local',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
};

