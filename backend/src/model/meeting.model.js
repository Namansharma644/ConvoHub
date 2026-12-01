import mongoose from "mongoose";

const meetingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },

    meetingCode: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    date: {
        type: Date,
        default: Date.now
    }
});

const meeting = mongoose.model("meeting", meetingSchema);

export { meeting };