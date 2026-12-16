
function MeetingControls({
    micMuted,
    setMicMuted,
    cameraOff,
    setCameraOff,
    leave,
    handleUserLeave
}) {
    return (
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
                title="Screen sharing will be implemented later"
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
    );
}

export default MeetingControls;
