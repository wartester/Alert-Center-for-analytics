import express from 'express';
import client from './redis-connection.js';
import dotenv from 'dotenv';
import passport from 'passport';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import indexRouter from './notificationEvents.js';
import { RedisStore } from 'connect-redis';
import mongoose from 'mongoose';
import { startMessageBroker } from './messageBroker.js';


dotenv.config({ path: ".env" });

console.log(process.env.REDIS_URI);

client.connect().then(async () => {
    console.log("notification server successfully connected to redis..");
    // Start the message broker
    await startMessageBroker();
}).catch(err => console.log(err));

await mongoose.connect(process.env.MONGO_URI);
const orgDb = mongoose.connection.useDb('org_db');
const User = orgDb.collection("users");

const app = express();
const createSessionStore = () => {
    return new RedisStore({
        client: client,
        ttl: 60000 * 60,
        prefix: "alert-center-session:",
    })
}

passport.deserializeUser(async (user, done) => {
    try {
        const findUser = await User.findOne({ EID: user.EID });
        if (!findUser) {
            throw new Error("User not found");
        } else {
            done(null, user);
        }
    } catch (err) {
        done(err, null);
    }
});

app.use( cors({
    origin: "http://localhost:4200",
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  }));
app.use(express.json());
app.use(cookieParser());
app.use(
    session({
        store: createSessionStore(),
        secret: process.env.SESSION_SECRET || "your-super-secret-key-change-in-production",
        saveUninitialized: false,
        resave: false,
        cookie: {
            maxAge: 1000 * 60 * 60,
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            // sameSite: "none",
        },
        name: 'alert-center-sid',
        rolling: true,
    })
)

app.use(passport.initialize());
app.use(passport.session());

app.use('/api', indexRouter);

app.listen(4000, () => console.log("Notification server is running on port", 4000))



