function VideoGrid({ videoRef, remoteStreams }) {
    return (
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
    )
}

export default VideoGrid;