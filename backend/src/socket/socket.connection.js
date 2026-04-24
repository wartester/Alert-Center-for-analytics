import userService from "../modules/users/user.service.js";
import { registerEvents } from "./socket.events.js";


const userSockets = {};
const connectedUsers = new Map();

export const establishSocketConnection = async (io, sessionMiddleware) => {

    io.use((socket, next) => {
        sessionMiddleware(
            socket.request,
            {},
            next
        );
    });

    io.use(async (socket, next) => {
        if (
            socket.request.session &&
            socket.request.session.passport &&
            socket.request.session.passport.user
        ) {
            try {
                const findUser = await userService.getUserByEID(socket.request.session.passport.user.EID);
                if (!findUser) return next(new Error("User not found"));
                socket.request.user = socket.request.session.passport?.user;
                next();
            } catch (error) {
                console.error('Socket authentication error:', error);
                return next(new Error("Authentication error"));
            }
        } else return next(new Error("Authentication error"));
    });


    io.on("connection", async (socket) => {
        console.log("User connected");

        userSockets[socket.id] = socket;
        registerEvents(socket, io);
        socket.on("disconnect", () => {
            connectedUsers.delete(socket.request.user.EID);
            io.emit("users_list", Array.from(connectedUsers.keys()));
            console.log("User disconnected");
            delete userSockets[socket.id];
        });
    });

    io.on("error", () => {
        console.log("failed to connect ");
    });

};
