import * as cookie from "cookie";
import jwt from "jsonwebtoken";

export const socketAuthMiddleware=(socket, next) => {
        try {
            const cookieHeaders = socket.handshake.headers.cookie;
            const cookies = cookie.parseCookie(cookieHeaders || "");
            const token = cookies.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decode = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            if (typeof decode === "string" || !decode.userId) {
                return next(new Error("Invalid token payload"));
            }

            socket.data.userId = decode.userId;
            next();
        }
        catch (err) {
            console.log("AUTH ERROR:", err.message);
            return next(new Error("Authentication required"));
        }
    };