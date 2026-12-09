import express, { urlencoded } from "express";
import mongoose from "mongoose";
import cors from "cors";
import { createServer } from "node:http";
import { connectToScoket } from "./socketManager.js";
import dotenv from "dotenv";
import userRoute from "./routes/user.routes.js";
import cookieParser from "cookie-parser";
import meetingRoute from "./routes/meeting.routes.js";
import meetingParticipantRoute from "./routes/meetingParticipant.route.js";

dotenv.config();
const PORT=process.env.PORT;



const app=express();
const server=createServer(app);
const io=connectToScoket(server);

app.set("port",(PORT || 8080));
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));
app.use(express.json({limit : "40kb"}));
app.use(urlencoded({limit:"40kb",extended : true}));
app.use(cookieParser());
app.use("/api/user",userRoute);
app.use("/api/meeting",meetingRoute);
app.use("/api/meetingParticipant",meetingParticipantRoute);


const start=async ()=>{
    const connectionDb=await mongoose.connect(process.env.MONGO_URL);

    console.log(`MONGO Connected DB Host: ${connectionDb.connection.host}`)
    server.listen(app.get("port"),()=>{
        console.log(`server start listen on port ${process.env.PORT || 8080}`);
    });
}

start();

