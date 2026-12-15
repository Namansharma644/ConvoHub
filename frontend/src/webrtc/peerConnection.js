export const createPeerConnection = (localStream, onRemoteStream) => {
    const peerConnection = new RTCPeerConnection({
        iceServers: [
            {
                urls: "stun:stun.l.google.com:19302"
            }
        ]
    });

    localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream)
    });

    peerConnection.ontrack = (event) => {
        const remoteStream = event.streams[0]

        if (typeof onRemoteStream === "function") {
            onRemoteStream(remoteStream);
        }
    }

    return peerConnection;
};