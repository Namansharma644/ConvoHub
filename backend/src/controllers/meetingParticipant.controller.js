import { meetingParticipant } from "../model/meetingParticipant.model.js";
import { meeting } from "../model/meeting.model.js";

const joinMeeting = async (req, res) => {
    try {
        const { meetingCode } = req.body;

        if (typeof meetingCode !== "string" || !meetingCode.trim()) {
            return res.status(400).json({
                success: false,
                message: "Meeting code is required"
            });
        }

        const existMeeting = await meeting.findOne({
            meetingCode
        });

        if (!existMeeting) {
            return res.status(404).json({
                success: false,
                message: "meeting not found !!"
            });
        }

        const existParticipant = await meetingParticipant.findOne({
            meetingId: existMeeting._id,
            userId: req.user.userId,
        });

        if (existParticipant) {
            if (existParticipant.leftAt === null) {
                return res.status(200).json({
                    success: true,
                    message: "Already active in this meeting"
                });
            }

            // Reactivate existing participant
            existParticipant.joinedAt = new Date();
            existParticipant.leftAt = null;

            await existParticipant.save();

            return res.status(200).json({
                success: true,
                message: "Meeting rejoined successfully",
                meetingParticipant: {
                    id: existParticipant._id,
                    role: existParticipant.role
                }
            });
        }

        const newMeetingParticipant = await meetingParticipant.create({
            meetingId: existMeeting._id,
            userId: req.user.userId
        });

        return res.status(201).json({
            success: true,
            message: "meeting joined successfully",
            meetingParticipant: {
                id: newMeetingParticipant._id,
                role: newMeetingParticipant.role
            }
        });
    }
    catch (err) {

        console.log("meeting join error occured", err);

        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already joined this meeting"
            });
        }
        return res.status(500).json({
            success: false,
            message: "Something went wrong while join the meeting."
        });
    }
}

const meetingDetail = async (req, res) => {
    try {
        const meetingCode = req.params.meetingCode.trim();
        console.log(meetingCode);

        if (!meetingCode) {
            return res.status(400).json({
                message: "Meeting code is required"
            });
        }

        const existMeeting = await meeting.findOne({
            meetingCode
        }).populate("userId", "name");

        console.log(existMeeting);

        if (!existMeeting) {
            return res.status(404).json({
                success: false,
                message: "meeting not found !!"
            });
        }

        const participationCount = await meetingParticipant.countDocuments({
            meetingId: existMeeting._id
        });

        return res.status(200).json({
            success: true,
            message: "meeting details fetach succesfully",
            meetingDetails: {
                meetingCode: existMeeting.meetingCode,
                hostName: existMeeting.userId.name,
                date: existMeeting.date,
                participationCount
            }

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

export default
    {
        joinMeeting,
        meetingDetail
    }