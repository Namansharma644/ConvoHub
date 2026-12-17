import { useState, useRef, useEffect } from "react";
import socket from "../socket/socket.js";
import { createPeerConnection } from "../webrtc/peerconnection.js";

function useWebRTC({ localStream, meetingCode }) {
    const [remoteStreams, setRemoteStreams] = useState({});
    const peerConnections = useRef(new Map());
    const pendingIceCandidates = useRef(new Map());
    const activeVideoTrack = useRef(null);

    useEffect(() => {
        if (!localStream) return;

        activeVideoTrack.current = localStream.getVideoTracks()[0];
    }, [localStream]);


    useEffect(() => {
        setRemoteStreams({});

        return () => {
            // Close all peer connections
            peerConnections.current.forEach((peerConnection) => {
                peerConnection.close();
            });

            // Clear both Maps
            peerConnections.current.clear();
            pendingIceCandidates.current.clear();
        };
    }, [meetingCode]);

    const createConnectionForPeer = (peer) => {
        if (!localStream) {
            console.error("Local media is not ready");
            return null;
        }
        //check if connection already exist 
        const existConnection = peerConnections.current.get(peer.socketId);

        if (existConnection) {
            return existConnection;
        }

        //create connection
        const peerConnection = createPeerConnection(
            localStream,
            activeVideoTrack.current,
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


    const replaceOutgoingVideoTrack = async (newTrack) => {
        const replacedSenders = [];

        try {
            const replacePromises = [];

            peerConnections.current.forEach((peerConnection) => {
                const videoSender = peerConnection
                    .getSenders()
                    .find((sender) => sender.track?.kind === "video");

                if (videoSender) {
                    replacePromises.push(
                        (async () => {
                            const previousTrack = videoSender.track;

                            await videoSender.replaceTrack(newTrack);

                            replacedSenders.push({
                                sender: videoSender,
                                previousTrack
                            });
                        })()
                    );
                }
            });

            await Promise.all(replacePromises);

            activeVideoTrack.current = newTrack;

            console.log("Outgoing video track replaced successfully");
        }
        catch (error) {
            console.error("Error replacing outgoing video track:", error);

            const rollbackResults = await Promise.allSettled(
                replacedSenders.map(({ sender, previousTrack }) =>
                    sender.replaceTrack(previousTrack)
                )
            );

            rollbackResults.forEach((result) => {
                if (result.status === "rejected") {
                    console.error("Failed to restore previous video track:", result.reason);
                }
            });

            throw error;
        }
    };


    const createOfferForPeer = async (peer) => {
        try {
            //create peer connection
            const peerConnection = createConnectionForPeer(peer);

            if (!peerConnection) return;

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

    const handleWebRTCOffer = async (data) => {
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

            if (!peerConnection) return;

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
                        console.error("answer forwarding failed:", response?.message);
                    }
                }
            )
        }
        catch (error) {
            console.error("Error handling WebRTC offer:", error);
        }
    }

    const handleWebRTCAnswer = async (data) => {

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

    const handlePeerLeft = (data) => {
        const socketId = data?.socketId;

        if (typeof socketId !== "string" || !socketId.trim()) {
            return;
        }

        // Close the peer connection
        const peerConnection = peerConnections.current.get(socketId);

        if (peerConnection) {
            peerConnection.close();
            peerConnections.current.delete(socketId);
        }

        // Remove pending ICE candidates
        pendingIceCandidates.current.delete(socketId);

        // Remove the remote stream
        setRemoteStreams((prev) => {
            if (!prev[socketId]) return prev;

            const updatedStreams = { ...prev };
            delete updatedStreams[socketId];

            return updatedStreams;
        });
    };


    return {
        remoteStreams,
        createConnectionForPeer,
        createOfferForPeer,
        flushPendingIceCandidate,
        handleWebRTCOffer,
        handleWebRTCAnswer,
        handleICEcandidate,
        handlePeerLeft,
        replaceOutgoingVideoTrack
    };
}

export default useWebRTC;