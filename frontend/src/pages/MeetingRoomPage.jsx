import { useParams, useNavigate } from "react-router";
import "./MeetingRoom.css";
import { useState, useEffect } from "react";
import socket from "../socket/socket.js";


function MeetingRoomPage() {
    const { meetingCode } = useParams();
    const [micMuted, setMicMuted] = useState(true);
    const [cameraOff, setCameraOff] = useState(true);
    const [socketStatus, setSocketStatus] = useState("Connecting...");
    const [socketError, setSocketError] = useState("");
    const [participants, setParticipants] = useState([]);
    const [leaveError, setLeaveError] = useState("");
    const [leave, setLeave] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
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
                (response) => {
                    if (!active) return;

                    if (response?.success) {
                        setParticipants(response?.participants || [])
                        setSocketStatus("Joined meeting successfully");
                        setSocketError("");

                        console.log("Meeting room joined:", response);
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

            socket.disconnect();
        };

    }, [meetingCode]);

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
                    <p>Video participants will appear here.</p>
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