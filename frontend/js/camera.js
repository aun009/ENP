// frontend/js/camera.js

const camera = (function() {
    let videoStream = null;
    const WEBCAM_ID = 'webcam';
    const CANVAS_ID = 'captureCanvas';

    async function initCamera() {
        const videoEl = document.getElementById(WEBCAM_ID);
        try {
            // Requesting 720p maximum as specified in D-01
            videoStream = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 1280 }, height: { ideal: 720 } }
            });
            videoEl.srcObject = videoStream;
            await videoEl.play();
            console.log("Webcam initialized at 720p constraints.");
        } catch (error) {
            console.error("Camera access denied or unavailable: ", error);
            alert("Warning: Camera access was denied, blocked by browser, or no webcam found.\n\nPlease check permissions or use the 'Upload Manual Fallback' field below.");
            // Non-fatal, fallback upload button handles constraints
        }
    }

    function captureBase64() {
        const videoEl = document.getElementById(WEBCAM_ID);
        const canvasEl = document.getElementById(CANVAS_ID);

        // If video stream is dead or missing, return empty.
        // Handled securely by app.js dropping processing
        if (!videoStream || !videoStream.active || videoEl.videoWidth === 0) {
            return "";
        }

        canvasEl.width = videoEl.videoWidth;
        canvasEl.height = videoEl.videoHeight;

        const ctx = canvasEl.getContext('2d');
        ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);

        // Returns "data:image/jpeg;base64,....." 
        // Our Python processor.py drops the comma automatically
        return canvasEl.toDataURL('image/jpeg', 0.8);
    }

    function killStream() {
        if (videoStream) {
            videoStream.getTracks().forEach(track => track.stop());
            videoStream = null;
        }
    }

    return {
        initCamera,
        captureBase64,
        killStream
    };
})();
