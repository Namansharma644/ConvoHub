import { useState, useEffect } from "react";

function useLocalMedia(meetingCode) {
    const [micMuted, setMicMuted] = useState(true);
    const [cameraOff, setCameraOff] = useState(true);
    const [localStream, setLocalStream] = useState(null);
    const [mediaReady, setMediaReady] = useState(false);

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

    return {
        localStream,
        mediaReady,
        micMuted,
        setMicMuted,
        cameraOff,
        setCameraOff
    };
}

export default useLocalMedia;
