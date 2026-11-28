import { Server } from "socket.io"

export const connectToScoket=(server)=>{
    const io=new Server(server);
     
    return io;
}