import { useState, useRef, useEffect } from "react";


function useScreenShare({ localStream, replaceOutgoingVideoTrack }) {
    const [screenStream, setScreenStream] = useState(null);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const cameraTrackRef = useRef(null);
    const screenStreamRef = useRef(null);

    useEffect(() => {
        return () => {
            const stream = screenStreamRef.current;

            if (stream) {
                stream.getTracks().forEach((track) => {
                    track.onended = null;
                    track.stop();
                });
            }
        };
    }, []);


    const startScreenShare = async () => {
        if (screenStreamRef.current) return;

        let stream = null;

        try {
            if (!localStream) {
                throw new Error("Local camera stream is not available");
            }

            const cameraTrack = localStream.getVideoTracks()[0];

            if (!cameraTrack) {
                throw new Error("Camera video track is not available");
            }

            stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false
            });

            const screenTrack = stream.getVideoTracks()[0];

            if (!screenTrack) {
                throw new Error("Screen video track is not available");
            }

            cameraTrackRef.current = cameraTrack;
            screenStreamRef.current = stream;

            screenTrack.onended = () => {
                stopScreenShare();
            };

            await replaceOutgoingVideoTrack(screenTrack);

            setScreenStream(stream);
            setIsScreenSharing(true);

        } catch (error) {
            console.error("Unable to share screen:", error);

            if (cameraTrackRef.current) {
                try {
                    await replaceOutgoingVideoTrack(cameraTrackRef.current);
                } catch (restoreError) {
                    console.error("Unable to restore camera after failure:", restoreError);
                }
            }

            if (stream) {
                stream.getTracks().forEach((track) => {
                    track.onended = null;
                    track.stop();
                });
            }

            screenStreamRef.current = null;
            cameraTrackRef.current = null;
            setScreenStream(null);
            setIsScreenSharing(false);
        }
    };

    const stopScreenShare = async () => {
        const cameraTrack = cameraTrackRef.current;
        const screenTrack = screenStreamRef.current?.getVideoTracks()[0];

        if (!cameraTrack || !screenTrack) return;

        try {
            // Prevent stop() from triggering onended again
            screenTrack.onended = null;

            // Restore camera for all connected peers
            await replaceOutgoingVideoTrack(cameraTrack);

            // Stop screen capture
            screenTrack.stop();

            // Clear references
            screenStreamRef.current = null;
            cameraTrackRef.current = null;

            // Update React state
            setScreenStream(null);
            setIsScreenSharing(false);

            console.log("Screen sharing stopped successfully");

        } catch (error) {
            console.error("Unable to restore camera track:", error);
        }
    }

    return {
        screenStream,
        isScreenSharing,
        startScreenShare,
        stopScreenShare
    };

};

export default useScreenShare;