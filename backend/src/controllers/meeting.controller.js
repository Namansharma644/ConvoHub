import { meeting } from "../model/meeting.model.js";
import { meetingParticipant } from "../model/meetingParticipant.model.js";
import crypto from "node:crypto";

const meetingCreate = async (req, res) => {
    try {
        const meetingCode =
            "CONVO-" + crypto.randomBytes(4).toString("hex").toUpperCase();

        const newMeeting = await meeting.create({
            userId: req.user.userId,
            meetingCode
        });

        const hostParticipant = await meetingParticipant.create({
            meetingId: newMeeting._id,
            userId: req.user.userId,
            role: "host"
        });

        return res.status(201).json({
            success: true,
            message: "Meeting created successfully",
            meeting: {
                _id: newMeeting._id,
                userId: newMeeting.userId,
                meetingCode: newMeeting.meetingCode
            },
             hostParticipant: {
                id: hostParticipant._id,
                role: hostParticipant.role
            }
        });
    }
    catch (err) {
        console.log("meeting error occured", err);
        return res.status(500).json({
            success: false,
            message: "Something went wrong while creating the meeting."
        });
    }
}

const getMyMeeting = async (req, res) => {
    try {
        const existMeeting = await meeting.find({
            userId: req.user.userId
        }).select("meetingCode date");

        if (existMeeting.length == 0) {
            return res.status(404).json({
                success: false,
                message: "meeting not found !!"
            });
        }

        return res.status(200).json({
            success: true,
            message: "meeting found succesfully",
            meetings: existMeeting
        });
    }
    catch (err) {
        console.log("meeting error occured", err);
        return res.status(500).json({
            success: false,
            message: "Something went wrong while retriving the meeting."
        });
    }
}

export default {
    meetingCreate,
    getMyMeeting
}