// Supabase's free plan rejects files over 50 MB; raise this on a bigger plan.
export const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB) || 50;
