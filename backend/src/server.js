import http from "http";
import { createApp } from "./app.js";
import connect, { client } from "./database/connection.js";
import { Server as SocketServer } from "socket.io";
import { establishSocketConnection } from "./socket/socket.connection.js";

import dotenv from "dotenv";
import path from "path";
import { __dirname } from "./util/path.util.js";

dotenv.config({ path: path.resolve(__dirname, ".env") });

export const user = process.env.NODEJS_GMAIL_APP_USER;
export const pass = process.env.NODEJS_GMAIL_APP_PASSWORD;

export const config = {
  service: "gmail",
  auth: {
    user: user,
    pass: pass,
  },
};

let app;
let server;
let io;


connect().then(() => {
  const { app: createdApp, sessionMiddleware } = createApp();
  app = createdApp;
  server = http.createServer(app);
  io = new SocketServer(server, {
    cors: {
      origin: "http://localhost:4200",
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization"],
      methods: ["GET", "POST"],
    },
  });

  establishSocketConnection(io, sessionMiddleware);


  process.on("SIGINT", async () => {
    try {
      await client.del("task_updates");
      console.log("Queues cleared on shutdown");
      process.exit(0);
    } catch (err) {
      console.error("Error while clearing Redis queues:", err);
      process.exit(1);
    }
  });



  server.listen(3000, () => {
    console.log("Server running on port 3000");
  });
});



export { app, server, io };
