import { meeting } from "../model/meeting.model.js";
import { meetingParticipant } from "../model/meetingParticipant.model.js";

export const registerMeetingHandlers = (io, socket) => {
    socket.on("meeting:join", async (data, acknowledge) => {
        //creating response 
        const respond = (result) => {
            if (typeof acknowledge === "function") {
                acknowledge(result);
            }
        };

        try {
            //extract data
            const meetingCode = data?.meetingCode;
            const userId = socket.data.userId;

            //validate data
            if (typeof meetingCode !== "string" || !meetingCode.trim()) {
                return respond({
                    success: false,
                    message: "Meeting code is required"
                });
            }

            //check meeting exist or not 
            const existMeeting = await meeting.findOne({
                meetingCode: meetingCode.trim()
            });

            if (!existMeeting) {
                return respond({
                    success: false,
                    message: "Meeting not found"
                });
            }

            //check meeting participant exist or active
            const existMeetingParticipant = await meetingParticipant.findOne({
                meetingId: existMeeting._id,
                userId,
                leftAt: null
            });

            if (!existMeetingParticipant) {
                let participant = await meetingParticipant.findOne({
                    meetingId: existMeeting._id,
                    userId,
                });

                //inactive
                if (!participant) {
                    return respond({
                        success: false,
                        message: "Participant not found"
                    });
                }

                participant = await meetingParticipant.findOneAndUpdate(
                    { _id: participant._id },
                    {
                        $set: {
                            joinedAt: new Date(),
                            leftAt: null
                        }
                    },
                    { new: true }
                );

                if (!participant) {
                    return respond({
                        success: false,
                        message: "Unable to reactivate participant"
                    });
                }
            }
            const roomName = `meeting:${existMeeting._id}`;

            // Check whether this socket is already in the room
            const alreadyInRoom = socket.rooms.has(roomName);
            let userAlreadyPresent = false;

            if (!alreadyInRoom) {
                // Handle multi-tab socket presence
                const existingSockets = await io.in(roomName).fetchSockets();

                userAlreadyPresent = existingSockets.some(
                    (existingSocket) =>
                        String(existingSocket.data.userId) === String(userId)
                );

                await socket.join(roomName);

                console.log(`Socket ${socket.id} joined ${roomName}`);
            }

            // Fetch currently active participants
            const activeParticipants = await meetingParticipant.find({
                meetingId: existMeeting._id,
                leftAt: null
            }).populate("userId", "name username");

            const participants = activeParticipants
                .filter((participant) => participant.userId)
                .map((participant) => ({
                    userId: String(participant.userId._id),
                    name: participant.userId.name,
                    username: participant.userId.username
                }));

            if (!alreadyInRoom && !userAlreadyPresent) {
                const joinedParticipant = participants.find(
                    (participant) => participant.userId === String(userId)
                );

                if (joinedParticipant) {
                    socket.to(roomName).emit("meeting:user-joined", {
                        ...joinedParticipant,
                        meetingCode: existMeeting.meetingCode
                    });
                }
            }

                return respond({
                    success: true,
                    message: alreadyInRoom
                        ? "Already joined this meeting"
                        : "Successfully joined meeting room",
                    meetingCode: existMeeting.meetingCode,
                    participants
                });
            }
        catch (err) {
                console.error("Meeting join error:", err);

                return respond({
                    success: false,
                    message: "Unable to join meeting"
                });
            }

        });

    socket.on("meeting:leave", async (data, acknowledge) => {
        console.log("meeting:leave event received", data);
        const respond = (result) => {
             console.log("Sending leave acknowledgement:", result);
            if (typeof acknowledge === "function") {
                acknowledge(result);
            }
        };
        try {

            const meetingCode = data?.meetingCode;
            const userId = socket.data.userId;

            if (typeof meetingCode !== "string" || !meetingCode.trim()) {
                return respond({
                    success: false,
                    message: "Meeting code is required"
                });
            }

            const existMeeting = await meeting.findOne({
                meetingCode : meetingCode.trim()
            });

            if (!existMeeting) {
                return respond({
                    success: false,
                    message: "Meeting not found"
                });
            }

            const roomName = `meeting:${existMeeting._id}`;
            const isInRoom = socket.rooms.has(roomName);

            if (!isInRoom) {
                return respond({
                    success: false,
                    message: "You are not part of that particular Room"
                });
            }

            await socket.leave(roomName);

            const remainingSockets = await io.in(roomName).fetchSockets();
            const userAlreadyPresent = remainingSockets.some(
                (remainingSockets) =>
                    String(remainingSockets.data.userId) === String(userId)
            );

            if (!userAlreadyPresent) {
                const updatedParticipant = await meetingParticipant.findOneAndUpdate(
                    {
                        meetingId: existMeeting._id,
                        userId,
                        leftAt: null
                    },
                    {
                        $set: {
                            leftAt: new Date()
                        }
                    },
                   { returnDocument: "after" }
                );

                if (!updatedParticipant) {
                    return respond({
                        success: false,
                        message: "You are not part of that particular Room"
                    });
                }

                io.to(roomName).emit("meeting:user-left", {
                    userId,
                    meetingCode: existMeeting.meetingCode
                });
            }

            return respond({
                success: true,
                message: "Successfully leave meeting room",
                meetingCode: existMeeting.meetingCode
            });
        }
        catch (err) {
            console.error("Meeting leave error:", err);

            return respond({
                success: false,
                message: "Unable to leave meeting"
            });
        }
    });

    let roomsToCheck = [];

    socket.on("disconnecting", () => {
        roomsToCheck = [...socket.rooms].filter(
            (room) => room.startsWith("meeting:")
        );

        console.log("room before disconnect", roomsToCheck);
    })

    socket.on("disconnect", async (reason) => {
        console.log(`Disconnected: ${socket.id}`);
        console.log(`Reason: ${reason}`);

        console.log("Captured meeting rooms:", roomsToCheck);

        try {
            for (const roomName of roomsToCheck) {
                const existingSockets =
                    await io.in(roomName).fetchSockets();


                const userStillPresent = existingSockets.some(
                    (remainingSocket) =>
                        String(remainingSocket.data.userId) ===
                        String(socket.data.userId)
                );

                console.log(
                    `User ${socket.data.userId} still present in ${roomName}:`,
                    userStillPresent
                );


                if (!userStillPresent) {
                    const meetingId = roomName.slice("meeting:".length);
                    const existMeeting = await meeting.findById(meetingId);

                    if (!existMeeting) {
                        console.log("Meeting no longer exists:", meetingId);
                        continue;
                    }
                    const updatedParticipant = await meetingParticipant.findOneAndUpdate(
                        {
                            meetingId: existMeeting._id,
                            userId : socket.data.userId,
                            leftAt: null
                        },
                        {
                            $set: {
                                leftAt: new Date()
                            }
                        },
                        {
                            new: true
                        }
                    );

                    if (!updatedParticipant) {
                        continue;
                    }

                    io.to(roomName).emit("meeting:user-left", {
                        userId: socket.data.userId,
                        meetingCode: existMeeting.meetingCode
                    });

                    console.log(
                        `User ${socket.data.userId} left meeting ${existMeeting.meetingCode}`
                    );
                }
            }
        } catch (err) {
            console.error("Disconnect handling error:", err);
        }
    });
}