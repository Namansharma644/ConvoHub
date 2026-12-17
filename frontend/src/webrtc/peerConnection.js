export const createPeerConnection = (localStream, videoTrack,onRemoteStream,  onIceCandidate) => {
    const peerConnection = new RTCPeerConnection({
        iceServers: [
            {
                urls: "stun:stun.l.google.com:19302"
            }
        ]
    });


    // Add audio tracks
    localStream.getAudioTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
    });

    // Add the currently active outgoing video track
    if (videoTrack) {
        peerConnection.addTrack(videoTrack, localStream);
    }


    peerConnection.ontrack = (event) => {
        const remoteStream = event.streams[0]

        if (typeof onRemoteStream === "function") {
            onRemoteStream(remoteStream);
        }
    }

    peerConnection.onicecandidate = (event) => {
        if (
            event.candidate &&
            typeof onIceCandidate === "function"
        ) {
            onIceCandidate(event.candidate.toJSON())
        }
    };

    peerConnection.onconnectionstatechange = () => {
        console.log("Peer connection state:", peerConnection.connectionState);
    };

    peerConnection.oniceconnectionstatechange = () => {
        console.log("ICE connection state:", peerConnection.iceConnectionState);
    };

    return peerConnection;
};