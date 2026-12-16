export const createPeerConnection = (localStream, onRemoteStream, onIceCandidate) => {
    const peerConnection = new RTCPeerConnection({
        iceServers: [
            {
                urls: "stun:stun.l.google.com:19302"
            }
        ]
    });


    localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream);
    });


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