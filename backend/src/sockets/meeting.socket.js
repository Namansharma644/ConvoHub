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

            const roomSockets = await io.in(roomName).fetchSockets();

            const peers = roomSockets
                .filter((roomSocket) => roomSocket.id !== socket.id)
                .map((roomSocket) => {
                    const participant = participants.find(
                        (participant) => participant.userId === String(roomSocket.data.userId)

                    );

                    if (!participant) {
                        return null;
                    }

                    return {
                        socketId: roomSocket.id,
                        ...participant
                    }
                }).filter(Boolean);

            return respond({
                success: true,
                message: alreadyInRoom
                    ? "Already joined this meeting"
                    : "Successfully joined meeting room",
                meetingCode: existMeeting.meetingCode,
                participants,
                peers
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
                meetingCode: meetingCode.trim()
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

            io.to(roomName).emit("meeting:peer-left", {
                socketId: socket.id,
                meetingCode: existMeeting.meetingCode
            });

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

                io.to(roomName).emit("meeting:peer-left", {
                    socketId: socket.id
                });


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
                            userId: socket.data.userId,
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

    socket.on("webrtc:offer", async (data, acknowledge) => {
        const respond = (result) => {
            if (typeof acknowledge === "function") {
                acknowledge(result);
            }
        }

        try {
            //extract data
            const meetingCode = data?.meetingCode;
            const targetSocketId = data?.targetSocketId;
            const offer = data?.offer;

            //validate data
            if (
                typeof meetingCode !== "string" ||
                !meetingCode.trim() ||
                typeof targetSocketId !== "string" ||
                !targetSocketId.trim() ||
                offer?.type !== "offer" ||
                typeof offer?.sdp !== "string" ||
                !offer?.sdp.trim()
            ) {
                return respond({
                    success: false,
                    message: "Invalid offer data"
                });
            }

            //check meeting
            const existMeeting = await meeting.findOne({
                meetingCode: meetingCode.trim()
            });

            if (!existMeeting) {
                return respond({
                    success: false,
                    message: "Meeting not found"
                });
            }

            //check sender exist in this meeting
            const roomName = `meeting:${existMeeting._id}`;

            if (!socket.rooms.has(roomName)) {
                return respond({
                    success: false,
                    message: "Sender is not in this meeting"
                });
            }

            //find target socket
            const roomSocket = await io.in(roomName).fetchSockets();

            const targetSocket = roomSocket.find(
                (participantSocket) => participantSocket.id === targetSocketId
            );

            if (!targetSocket || targetSocket.id === socket.id) {
                return respond({
                    success: false,
                    message: "Target participant not found"
                });
            }

            //send offer to targetSocket
            io.to(targetSocketId).emit("webrtc:offer", {
                meetingCode: existMeeting.meetingCode,
                fromSocketId: socket.id,
                fromUserId: socket.data.userId,
                offer
            });

            return respond({
                success: true,
                message: "Offer forwarded successfully"
            });
        }
        catch (err) {
            console.error("WebRTC offer error:", err);

            return respond({
                success: false,
                message: "Unable to forward offer"
            });
        }
    });
    socket.on("webrtc:answer", async (data, acknowledge) => {
        const respond = (result) => {
            if (typeof acknowledge === "function") {
                acknowledge(result);
            }
        }

        try {
            //extract data
            const meetingCode = data?.meetingCode;
            const targetSocketId = data?.targetSocketId;
            const answer = data?.answer;

            //validate data
            if (
                typeof meetingCode !== "string" ||
                !meetingCode.trim() ||
                typeof targetSocketId !== "string" ||
                !targetSocketId.trim() ||
                answer?.type !== "answer" ||
                typeof answer?.sdp !== "string" ||
                !answer?.sdp.trim()
            ) {
                return respond({
                    success: false,
                    message: "Invalid answer data"
                });
            }

            //check meeting
            const existMeeting = await meeting.findOne({
                meetingCode: meetingCode.trim()
            });

            if (!existMeeting) {
                return respond({
                    success: false,
                    message: "Meeting not found"
                });
            }

            //check sender exist in this meeting
            const roomName = `meeting:${existMeeting._id}`;

            if (!socket.rooms.has(roomName)) {
                return respond({
                    success: false,
                    message: "Sender is not in this meeting"
                });
            }

            //find target socket
            const roomSockets = await io.in(roomName).fetchSockets();

            const targetSocket = roomSockets.find(
                (participantSocket) => participantSocket.id === targetSocketId
            );

            if (!targetSocket || targetSocket.id === socket.id) {
                return respond({
                    success: false,
                    message: "Target participant not found"
                });
            }

            //send answer to targetSocket
            io.to(targetSocketId).emit("webrtc:answer", {
                meetingCode: existMeeting.meetingCode,
                fromSocketId: socket.id,
                fromUserId: socket.data.userId,
                answer
            });

            return respond({
                success: true,
                message: "answer forwarded successfully"
            });
        }
        catch (err) {
            console.error("WebRTC answer error:", err);

            return respond({
                success: false,
                message: "Unable to forward answer"
            });
        }
    });

    socket.on("webrtc:ice-candidate", async (data, acknowledge) => {
        const respond = (result) => {
            if (typeof acknowledge === "function") {
                acknowledge(result);
            }
        }

        try {
            //extract data
            const meetingCode = data?.meetingCode;
            const targetSocketId = data?.targetSocketId;
            const candidate = data?.candidate;

            //validate data
            if (
                typeof meetingCode !== "string" ||
                !meetingCode.trim() ||
                typeof targetSocketId !== "string" ||
                !targetSocketId.trim() ||
                typeof candidate?.candidate !== "string" ||
                !candidate?.candidate.trim()
            ) {
                return respond({
                    success: false,
                    message: "Invalid candidate data"
                });
            }

            //check meeting
            const existMeeting = await meeting.findOne({
                meetingCode: meetingCode.trim()
            });

            if (!existMeeting) {
                return respond({
                    success: false,
                    message: "Meeting not found"
                });
            }

            //check sender exist in this meeting
            const roomName = `meeting:${existMeeting._id}`;

            if (!socket.rooms.has(roomName)) {
                return respond({
                    success: false,
                    message: "Sender is not in this meeting"
                });
            }

            //find target socket
            const roomSockets = await io.in(roomName).fetchSockets();

            const targetSocket = roomSockets.find(
                (participantSocket) => participantSocket.id === targetSocketId
            );

            if (!targetSocket || targetSocket.id === socket.id) {
                return respond({
                    success: false,
                    message: "Target participant not found"
                });
            }

            //send candidate to targetSocket
            io.to(targetSocketId).emit("webrtc:ice-candidate", {
                meetingCode: existMeeting.meetingCode,
                fromSocketId: socket.id,
                fromUserId: socket.data.userId,
                candidate
            });

            return respond({
                success: true,
                message: "candidate forwarded successfully"
            });
        }
        catch (err) {
            console.error("WebRTC ccandidate error:", err);

            return respond({
                success: false,
                message: "Unable to forward candidate"
            });
        }
    });
}