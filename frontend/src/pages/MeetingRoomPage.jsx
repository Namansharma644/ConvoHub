import { useParams, useNavigate } from "react-router";
import "./MeetingRoom.css";
import { useState, useEffect, useRef } from "react";
import socket from "../socket/socket.js";
import useLocalMedia from "../hooks/useLocalMedia.js";
import useWebRTC from "../hooks/useWebRTC.js";
import VideoGrid from "../components/VideoGrid.jsx";
import ParticipantsPanel from "../components/ParticipantsPanel.jsx";
import MeetingControls from "../components/MeetingControls.jsx";
import useScreenShare from "../hooks/useScreenShare.js";



function MeetingRoomPage() {
    const { meetingCode } = useParams();
    const [socketStatus, setSocketStatus] = useState("Connecting...");
    const [socketError, setSocketError] = useState("");
    const [participants, setParticipants] = useState([]);
    const [leaveError, setLeaveError] = useState("");
    const [leave, setLeave] = useState(false);
    const {
        localStream,
        mediaReady,
        micMuted,
        setMicMuted,
        cameraOff,
        setCameraOff
    } = useLocalMedia(meetingCode);
    const {
        remoteStreams,
        createOfferForPeer,
        handleWebRTCOffer,
        handleWebRTCAnswer,
        handleICEcandidate,
        handlePeerLeft,
        replaceOutgoingVideoTrack
    } = useWebRTC({
        localStream,
        meetingCode
    });
    const {
        screenStream,
        isScreenSharing,
        startScreenShare,
        stopScreenShare
    } = useScreenShare({
        localStream,
        replaceOutgoingVideoTrack
    });
    const navigate = useNavigate();
    const videoRef = useRef(null);



    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.srcObject = isScreenSharing
                ? screenStream
                : localStream;
        }

        if (localStream) {
            localStream.getAudioTracks().forEach((track) => {
                track.enabled = !micMuted;
            });

            localStream.getVideoTracks().forEach((track) => {
                track.enabled = !cameraOff;
            });
        }
    }, [
        localStream,
        screenStream,
        isScreenSharing,
        micMuted,
        cameraOff
    ]);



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

        socket.on("connect", handleConnect);
        socket.on("connect_error", handleConnectError);
        socket.on("disconnect", handleDisconnect);
        socket.on("meeting:user-joined", handleUserJoined);
        socket.on("meeting:user-left", handleUserLeft);
        socket.on("webrtc:offer", handleWebRTCOffer);
        socket.on("webrtc:answer", handleWebRTCAnswer);
        socket.on("webrtc:ice-candidate", handleICEcandidate);
        socket.on("meeting:peer-left", handlePeerLeft);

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
            socket.off("meeting:peer-left", handlePeerLeft);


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

    return (
        <main className="meeting-room">

            <header className="meeting-header">
                <h1>ConvoHub</h1>
                <p>{meetingCode}</p>
            </header>


            <section className="meeting-content">

                <div className="video-stage">
                    <h2>Meeting Video Area</h2>

                    <VideoGrid
                        videoRef={videoRef}
                        remoteStreams={remoteStreams}
                    />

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

                <ParticipantsPanel participants={participants} />

            </section>

            <MeetingControls
                micMuted={micMuted}
                setMicMuted={setMicMuted}
                cameraOff={cameraOff}
                setCameraOff={setCameraOff}
                leave={leave}
                handleUserLeave={handleUserLeave}
                isScreenSharing={isScreenSharing}
                startScreenShare={startScreenShare}
                stopScreenShare={stopScreenShare}
            />
        </main>
    );
}

export default MeetingRoomPage;