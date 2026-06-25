export const storageConfig = {
  mediaStorageDriver: process.env.MEDIA_STORAGE_DRIVER ?? 'local',
  localMediaPath: process.env.LOCAL_MEDIA_PATH ?? '/app/uploads',
  r2: {
    accountId: process.env.R2_ACCOUNT_ID ?? '',
    accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
    bucket: process.env.R2_BUCKET ?? '',
    publicUrl: process.env.R2_PUBLIC_URL ?? '',
    endpoint: process.env.R2_ENDPOINT ?? '',
    region: process.env.R2_REGION ?? 'auto',
  },
};
