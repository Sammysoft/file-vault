import dotenv from "dotenv";
dotenv.config();
function req(name, fallback) {
    const v = process.env[name] ?? fallback;
    if (v === undefined)
        throw new Error(`Missing required env var: ${name}`);
    return v;
}
export const config = {
    port: Number(process.env.PORT ?? 4000),
    corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
    jwtSecret: req("JWT_SECRET", "dev-secret-change-me"),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
    shareTtlSeconds: Number(process.env.SHARE_TOKEN_TTL_SECONDS ?? 3600),
    maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES ?? 10 * 1024 * 1024),
    s3: {
        endpoint: process.env.S3_ENDPOINT,
        region: process.env.S3_REGION ?? "us-east-1",
        bucket: req("S3_BUCKET", "filevault"),
        accessKey: req("S3_ACCESS_KEY", "minioadmin"),
        secretKey: req("S3_SECRET_KEY", "minioadmin"),
        forcePathStyle: (process.env.S3_FORCE_PATH_STYLE ?? "true") === "true",
        presignExpires: Number(process.env.PRESIGN_EXPIRES_SECONDS ?? 300),
    },
    allowedContentTypes: ["image/", "application/pdf"],
};
