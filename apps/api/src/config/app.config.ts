export const appConfig = {
  appEnv: process.env.APP_ENV ?? 'local',
  apiPort: Number(process.env.API_PORT ?? 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
};
