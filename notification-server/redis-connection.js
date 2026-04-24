import { createClient } from "redis";

const redisUrl = process.env.REDIS_URI;
const client = createClient({ url: redisUrl });
export default client;