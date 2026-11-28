import mongoose, { Schema } from "mongoose";

const userSchema=new Schema(
    {
        name : {
            type : String,
            required : true
        },
        username : {
            type : String,
            required : true,
            unique : true
        },
        Password : {
            type : String,
            required : true,
            select : false
        },
        token : {
            type : String,
        }
    }
);

const user=mongoose.model("user",userSchema);

export {user};