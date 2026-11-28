import mongoose from "mongoose";


const meetingSchema=new Schema({
    userId  : {
        type : mongoose.Schema.Types.ObjectId,
        ref : "user",
    },
    meetingCode  : {
        type : String,
        required : true
    },
    Date  : {
        type : Date,
        default : Date.now,
        required : true
    }
});

const meeting= mongoose.model("meeting",meetingSchema);

export {meeting};