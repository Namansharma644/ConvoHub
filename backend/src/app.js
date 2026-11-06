import express, { urlencoded } from "express";
import mongoose from "mongoose";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";


const app=express();
const server=createServer(app);
const io=new Server(server);

app.set("port",(process.env.PORT || 8080));
app.use(cors());
app.use(express.json({limit : "40kb"}));
app.use(urlencoded({limit:"40kb",extended : "true"}));


const start=async ()=>{
    const connectionDb=await mongoose.connect("mongodb+srv://naman:naman2468@cluster0.rielv2p.mongodb.net/");

    console.log(`MONGO Connected DB Host: ${connectionDb.connection.host}`)
    server.listen(app.get("port"),()=>{
        console.log(`server start listen on port ${process.env.PORT || 8080}`);
    });
}

start();

