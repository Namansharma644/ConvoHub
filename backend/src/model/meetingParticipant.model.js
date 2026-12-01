import mongoose from "mongoose";

const meetingParticipantSchema = new mongoose.Schema({
    meetingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "meeting",
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },
    role: {
        type: String,
        enum: ["host", "participant"],
        default: "participant"
    },

    joinedAt: {
        type: Date,
        default: Date.now
    },

    leftAt: {
        type: Date,
        default: null
    }
}, { timestamps: true });

meetingParticipantSchema.index(
    { meetingId: 1, userId: 1 },
    { unique: true }
);

const meetingParticipant = mongoose.model(
    "meetingParticipant",
    meetingParticipantSchema
);

export { meetingParticipant };