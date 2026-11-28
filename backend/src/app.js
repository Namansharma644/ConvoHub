import express, { urlencoded } from "express";
import mongoose from "mongoose";
import cors from "cors";
import { createServer } from "node:http";
import { connectToScoket } from "./scoketManger.js";
import dotenv from "dotenv";
import userRoute from "./routes/user.routes.js";

dotenv.config();
const PORT=process.env.PORT;



const app=express();
const server=createServer(app);
const io=connectToScoket(server);

app.set("port",(PORT || 8080));
app.use(cors());
app.use(express.json({limit : "40kb"}));
app.use(urlencoded({limit:"40kb",extended : "true"}));
app.use("/api/user",userRoute);


const start=async ()=>{
    const connectionDb=await mongoose.connect(process.env.MONGO_URL);

    console.log(`MONGO Connected DB Host: ${connectionDb.connection.host}`)
    server.listen(app.get("port"),()=>{
        console.log(`server start listen on port ${process.env.PORT || 8080}`);
    });
}

start();

