import { useParams, useNavigate } from "react-router";
import "./MeetingRoom.css";
import { useState, useEffect, useRef } from "react";
import socket from "../socket/socket.js";
import { createPeerConnection } from "../webrtc/peerconnection.js";


function MeetingRoomPage() {
    const { meetingCode } = useParams();
    const [micMuted, setMicMuted] = useState(true);
    const [cameraOff, setCameraOff] = useState(true);
    const [socketStatus, setSocketStatus] = useState("Connecting...");
    const [socketError, setSocketError] = useState("");
    const [participants, setParticipants] = useState([]);
    const [leaveError, setLeaveError] = useState("");
    const [leave, setLeave] = useState(false);
    const [localStream, setLocalStream] = useState(null);
    const [remoteStreams, setRemoteStreams] = useState({});
    const [mediaReady, setMediaReady] = useState(false);
    const navigate = useNavigate();
    const videoRef = useRef(null);
    const peerConnections = useRef(new Map());
    const pendingIceCandidates = useRef(new Map());


    useEffect(() => {
        if (videoRef.current && localStream) {
            videoRef.current.srcObject = localStream;
        }

        if (localStream) {
            localStream.getAudioTracks().forEach((track) => {
                track.enabled = !micMuted;
            });

            localStream.getVideoTracks().forEach((track) => {
                track.enabled = !cameraOff;
            });
        }

    }, [localStream, micMuted, cameraOff]);

    useEffect(() => {
        let stream = null;
        let active = true;
        setMediaReady(false);
        setLocalStream(null);

        const accessLocalMedia = async () => {
            if (!active) return;

            try {
                const mediaStream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: true
                });

                if (!active) {
                    mediaStream.getTracks().forEach((track) => track.stop());
                    return;
                }

                stream = mediaStream;
                setLocalStream(stream);
                setMediaReady(true);

                console.log("Local media accessed successfully");
            }
            catch (error) {
                if (active) {
                    setMediaReady(false);
                    console.log("error occered during take premmission", error);
                }
            }
        }
        accessLocalMedia();

        return () => {
            active = false;

            if (stream) {
                stream.getTracks().forEach((track) => track.stop());
            }

        }
    }, [meetingCode]);


    useEffect(() => {
        if (!mediaReady) return;

        let active = true;

        const handleUserJoined = (data) => {
            if (!active) return;
            console.log("New participant joined:", data);

            setParticipants((prev) => {
                if (prev.some((participant) => participant.userId == String(data.userId))) {
                    return prev;
                }

                return [...prev, {
                    userId: String(data.userId),
                    name: data.name,
                    username: data.username
                }];
            })


        }

        const handleUserLeft = (data) => {
            if (!active) return;

            console.log("Participant left:", data);

            setParticipants((prev) =>
                prev.filter((participant) => participant.userId != String(data.userId))
            );
        }

        const handleConnect = () => {
            if (!active) return;

            setSocketStatus("Connected. Joining meeting...");
            setSocketError("");

            socket.emit(
                "meeting:join",
                { meetingCode },
                async (response) => {
                    if (!active) return;

                    if (response?.success) {
                        setParticipants(response?.participants || [])
                        setSocketStatus("Joined meeting successfully");
                        setSocketError("");

                        console.log("Meeting room joined:", response);

                        const peers = response?.peers || [];

                        await Promise.all(
                            peers.map((peer) => createOfferForPeer(peer))
                        );
                    }
                    else {
                        setSocketStatus("Unable to join meeting");

                        setSocketError(
                            response?.message ||
                            "Unable to join meeting room."
                        );
                    }
                }
            )
        }

        const handleConnectError = (error) => {
            if (!active) return;

            setSocketStatus("Connection failed");
            setSocketError(error.message);
        }


        const handleDisconnect = (reason) => {
            if (!active) return;

            setSocketStatus("Disconnected");
            console.log("Socket disconnected:", reason);
        };

        const handleWebRTCOffer = async (data) => {
            if (!active) return;

            try {
                if (
                    data?.meetingCode !== meetingCode ||
                    typeof data?.fromSocketId !== "string" ||
                    !data.fromSocketId.trim() ||
                    data.fromSocketId === socket.id ||
                    data?.offer?.type !== "offer" ||
                    typeof data?.offer?.sdp !== "string" ||
                    !data.offer.sdp.trim()
                ) {
                    return;
                }

                const peer = {
                    socketId: data.fromSocketId
                }

                const peerConnection = createConnectionForPeer(peer);

                await peerConnection.setRemoteDescription(
                    new RTCSessionDescription(data.offer)
                );

                await flushPendingIceCandidate(data.fromSocketId, peerConnection);

                //generate SDP answer
                const answer = await peerConnection.createAnswer();

                //set answer as local discription
                await peerConnection.setLocalDescription(answer);

                //send answer through socket
                socket.emit(
                    "webrtc:answer",
                    {
                        meetingCode: data.meetingCode,
                        targetSocketId: data.fromSocketId,
                        answer: peerConnection.localDescription
                    },
                    (response) => {
                        if (!response?.success) {
                            console.error("anser forwarding failed:", response?.message);
                        }
                    }
                )
            }
            catch (error) {
                console.error("Error handling WebRTC offer:", error);
            }
        }

        const handleWebRTCAnswer = async (data) => {
            if (!active) return;

            try {
                if (
                    data?.meetingCode !== meetingCode ||
                    typeof data?.fromSocketId !== "string" ||
                    !data.fromSocketId.trim() ||
                    data.fromSocketId === socket.id ||
                    data?.answer?.type !== "answer" ||
                    typeof data?.answer?.sdp !== "string" ||
                    !data.answer.sdp.trim()
                ) {
                    return;
                }

                //check existing connection
                const peerConnection = peerConnections.current.get(
                    data.fromSocketId
                );

                if (!peerConnection) {
                    console.error("Peer connection not found:", data.fromSocketId);
                    return;
                }

                //apply answer sdp on remote
                await peerConnection.setRemoteDescription(
                    new RTCSessionDescription(data.answer)
                );


                await flushPendingIceCandidate(data.fromSocketId, peerConnection);
            }
            catch (error) {
                console.error("Error handling WebRTC answer:", error);
            }
        }

        const handleICEcandidate = async (data) => {
            if (!active) return;

            try {
                if (
                    data?.meetingCode !== meetingCode ||
                    typeof data?.fromSocketId !== "string" ||
                    !data.fromSocketId.trim() ||
                    data.fromSocketId === socket.id ||
                    typeof data?.candidate?.candidate !== "string" ||
                    !data.candidate.candidate.trim()
                ) {
                    return;
                }

                const peerConnection = peerConnections.current.get(
                    data.fromSocketId
                );

                if (peerConnection && peerConnection.remoteDescription) {
                    await peerConnection.addIceCandidate(
                        new RTCIceCandidate(data.candidate)
                    );
                }
                else {
                    const socketId = data.fromSocketId;

                    if (!pendingIceCandidates.current.has(socketId)) {
                        pendingIceCandidates.current.set(socketId, []);
                    }

                    pendingIceCandidates.current.get(socketId).push(data.candidate);
                }
            }
            catch (error) {
                console.error("Error handling ICE candidate:", error);
            }
        }

        socket.on("connect", handleConnect);
        socket.on("connect_error", handleConnectError);
        socket.on("disconnect", handleDisconnect);
        socket.on("meeting:user-joined", handleUserJoined);
        socket.on("meeting:user-left", handleUserLeft);
        socket.on("webrtc:offer", handleWebRTCOffer);
        socket.on("webrtc:answer", handleWebRTCAnswer);
        socket.on("webrtc:ice-candidate", handleICEcandidate);

        if (socket.connected) {
            handleConnect();
        } else {
            socket.connect();
        }

        return () => {
            active = false;

            socket.off("connect", handleConnect);
            socket.off("connect_error", handleConnectError);
            socket.off("disconnect", handleDisconnect);
            socket.off("meeting:user-joined", handleUserJoined);
            socket.off("meeting:user-left", handleUserLeft);
            socket.off("webrtc:offer", handleWebRTCOffer);
            socket.off("webrtc:answer", handleWebRTCAnswer);
            socket.off("webrtc:ice-candidate", handleICEcandidate);

            peerConnections.current.forEach((peerConnection) => {
                peerConnection.close();
            });

            peerConnections.current.clear();
            pendingIceCandidates.current.clear();

            socket.disconnect();
        };

    }, [meetingCode, mediaReady]);

    const handleUserLeave = () => {
        if (!socket.connected) {
            setLeaveError("Connection lost. Please reconnect before leaving.");
            return;
        }
        setLeaveError("");
        setLeave(true);

        socket.emit(
            "meeting:leave",
            { meetingCode },
            (response) => {
                setLeave(false);

                if (response?.success) {
                    console.log("leave Meeting", response.data);
                    navigate("/dashboard");
                }
                else {
                    setLeaveError(
                        response?.message ||
                        "Unable to join meeting room."
                    );
                }
            }
        );
    }

    const createConnectionForPeer = (peer) => {
        //check if connection already exist 
        const existConnection = peerConnections.current.get(peer.socketId);

        if (existConnection) {
            return existConnection;
        }

        //create connection
        const peerConnection = createPeerConnection(
            localStream,
            (stream) => {
                setRemoteStreams((prev) => ({
                    ...prev,
                    [peer.socketId]: stream
                }));
            },
            (candidate) => {
                socket.emit("webrtc:ice-candidate",
                    {
                        meetingCode,
                        targetSocketId: peer.socketId,
                        candidate
                    },
                    (response) => {
                        if (!response?.success) {
                            console.error(
                                "ICE candidate forwarding failed:",
                                response?.message
                            );
                        }
                    }
                )
            }
        );
        // Store it using the remote socket ID
        peerConnections.current.set(peer.socketId, peerConnection);
        return peerConnection;
    }

    const createOfferForPeer = async (peer) => {
        try {
            //create peer connection
            const peerConnection = createConnectionForPeer(peer);

            //generate SDP offer
            const offer = await peerConnection.createOffer();

            //set offer as local discription
            await peerConnection.setLocalDescription(offer);

            //send offer through socket
            socket.emit(
                "webrtc:offer",
                {
                    meetingCode,
                    targetSocketId: peer.socketId,
                    offer: peerConnection.localDescription
                },
                (response) => {
                    if (!response?.success) {
                        console.error("Offer forwarding failed:", response?.message);
                    }
                }
            )
        }
        catch (error) {
            console.error("Error creating offer:", error);
        }
    }

    const flushPendingIceCandidate = async (socketId, peerConnection) => {
        const candidates = pendingIceCandidates.current.get(socketId) || [];

        for (const candidate of candidates) {
            await peerConnection.addIceCandidate(
                new RTCIceCandidate(candidate)
            );
        }

        pendingIceCandidates.current.delete(socketId);
    }


    return (
        <main className="meeting-room">

            <header className="meeting-header">
                <h1>ConvoHub</h1>
                <p>{meetingCode}</p>
            </header>


            <section className="meeting-content">

                <div className="video-stage">
                    <h2>Meeting Video Area</h2>

                    <div className="video-grid">

                        <div className="video-tile">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                            />
                            <p>You</p>
                        </div>

                        {Object.entries(remoteStreams).map(([socketId, stream]) => (
                            <div className="video-tile" key={socketId}>
                                <video
                                    ref={(videoElement) => {
                                        if (
                                            videoElement &&
                                            videoElement.srcObject !== stream
                                        ) {
                                            videoElement.srcObject = stream;
                                        }
                                    }}
                                    autoPlay
                                    playsInline
                                />
                                <p>Remote Participant</p>
                            </div>
                        ))}

                    </div>

                    <p className="socket-status">
                        {socketStatus}
                    </p>

                    {socketError && (
                        <p role="alert" className="socket-error">
                            {socketError}
                        </p>
                    )}
                    {leaveError && (
                        <p role="alert" className="socket-error">
                            {leaveError}
                        </p>
                    )}
                </div>


                <aside className="participants-panel">
                    <h2>Participants ({participants.length})</h2>

                    {participants.length == 0 ? (
                        <p>No participants yet.</p>
                    ) : (
                        participants.map((participant) => (
                            <div key={participant.userId}>
                                <p>{participant.name}</p>
                                <p>@{participant.username}</p>
                            </div>
                        )))}
                </aside>

            </section>

            <footer className="meeting-controls">

                <button
                    type="button"
                    className={`control-btn ${micMuted ? "control-btn-off" : ""}`}
                    onClick={() => setMicMuted((prev) => !prev)}
                    aria-pressed={micMuted}
                >
                    {micMuted ? "Unmute" : "Mute"}
                </button>

                <button
                    type="button"
                    className={`control-btn ${cameraOff ? "control-btn-off" : ""}`}
                    onClick={() => setCameraOff((prev) => !prev)}
                    aria-pressed={cameraOff}
                >
                    {cameraOff ? "Turn Camera On" : "Camera"}
                </button>

                <button
                    type="button"
                    className="control-btn"
                    disabled
                    title="Screen sharing will be implemented in Phase 5"
                >
                    Share Screen
                </button>

                <button
                    type="button"
                    className="control-btn control-btn-danger"
                    onClick={handleUserLeave}
                    disabled={leave}
                    title="Leave this meeting"
                >
                    {leave ? "Leaving..." : "Leave Meeting"}
                </button>

            </footer>

        </main>
    );
}

export default MeetingRoomPage;