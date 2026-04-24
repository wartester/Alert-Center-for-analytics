import express from "express";
import cookieParser from "cookie-parser";
import session from "express-session";
import passport from "passport";
import "./config/passport.js";
import indexRouter from "./routes/index.js";
import cors from "cors";
import { RedisStore } from "connect-redis";
import { client } from "./database/connection.js";
import AWS from 'aws-sdk';
import { io } from './server.js';
import path from 'path'
import { s3 } from "./modules/s3/s3.constants.js";
import Report from "./util/reports.schema.js";
import mongoose from "mongoose";

export const createSessionStore = () => {
        return new RedisStore({
                client: client,
                ttl: 60000 * 60,
                prefix: "alert-center-session:",
        });
};



export const createApp = () => {
        const app = express();
        const sessionMiddleware = session({
                secret: process.env.SESSION_SECRET || "your-super-secret-key-change-in-production",
                saveUninitialized: false,
                resave: false,
                cookie: {
                        maxAge: 1000 * 60 * 60,
                        httpOnly: true,
                        secure: process.env.NODE_ENV === 'production',
                        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
                        // sameSite: 'none',
                },
                name: 'alert-center-sid',
                store: createSessionStore(),
                rolling: true,
        });

        app.use(
                cors({
                        origin: "http://localhost:4200",
                        allowedHeaders: ["Content-Type", "Authorization"],
                        credentials: true,
                        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
                })
        );
        app.use(express.static("./public"));
        app.use(express.json());
        app.use(cookieParser());
        app.use(sessionMiddleware);
        app.use(passport.initialize());
        app.use(passport.session());

        AWS.config.update({
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                region: process.env.AWS_REGION || 'ap-south-1'
        });



        app.use("/api", indexRouter);

        app.post('/api/resultSQSCallBack', async (req, res) => {
                if (!req.body) req.body = {};
                const data = req.body.data;
                if (!data || data == {}) {
                        res.status(401).send({
                                msg: "bad request"
                        })
                        res.end();
                }

                const downloadUrl = s3.getSignedUrl('getObject', {
                        Bucket: process.env.S3_BUCKET_NAME,
                        Key: data.result,
                        Expires: 300,
                        ResponseContentDisposition: `attachment; filename="${path.basename(data.result)}"`
                });

                if (data.isDeepAnalysis) {
                        io.to(data.socketId).emit("result", { msg: data.result });
                        const report = await Report.findOne({ taskId: data.taskId, userId: data.userId });
                        console.log(report)
                        if (!report) {
                                await Report.create({
                                        userId: new mongoose.Types.ObjectId(data.userId),
                                        taskId: new mongoose.Types.ObjectId(data.taskId),
                                        reports: [
                                                {
                                                        fileKey: data.result
                                                }
                                        ]
                                })
                        }
                        else {
                                await Report.updateOne({ taskId: data.taskId, userId: data.userId }, {
                                        $push: {
                                                reports: {
                                                        fileKey: data.result
                                                }
                                        }
                                })
                        }
                }
                else
                        io.to(data.socketId).emit("result", { msg: data.result });
                res.status(200).send({
                        msg: "success"
                })
        })

        return { app, sessionMiddleware };
};
