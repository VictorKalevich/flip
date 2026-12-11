import { mulberry32 } from '../domain/rng';

/** Случайность приложения для домена (research R10): зерно — из crypto. */
export const rng = mulberry32(crypto.getRandomValues(new Uint32Array(1))[0]!);
