import { Server } from "socket.io"
import { socketAuthMiddleware } from "./middlewares/socketAuth.middleware.js";
import { registerMeetingHandlers } from "./sockets/meeting.socket.js";

export const connectToScoket = (server) => {
    const io = new Server(server);

    io.use(socketAuthMiddleware);
    io.on("connection", (socket) => {
        console.log(`connected ${socket.id}`);
        registerMeetingHandlers(io, socket);
    });

    return io;
}