
/* =========================================
   LIVING PORTRAIT
   PAGE 04 - CAMERA ENGINE
========================================= */


// =========================================
// CAMERA STATE
// =========================================

let cameraStream = null;

let currentFacingMode = "user";


// =========================================
// CAMERA CONFIGURATION
// =========================================

const cameraSettings = {
    audio: false,

    video: {
        facingMode: currentFacingMode,

        width: {
            ideal: 1280
        },

        height: {
            ideal: 720
        },

        frameRate: {
            ideal: 30,
            max: 30
        }
    }
};


// =========================================
// START CAMERA
// =========================================

export async function startCamera(videoElement) {

    try {

        // Check browser camera support
        if (!navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia) {

            throw new Error(
                "Camera API is not supported in this browser."
            );

        }


        // Stop an existing camera stream
        stopCamera();


        // Request camera access
        cameraStream = await navigator.mediaDevices.getUserMedia(
            cameraSettings
        );


        // Connect stream to video element
        videoElement.srcObject = cameraStream;


        // Wait until video can play
        await new Promise((resolve, reject) => {

            videoElement.onloadedmetadata = resolve;

            videoElement.onerror = () => {
                reject(new Error("Video failed to load."));
            };

        });


        await videoElement.play();


        console.log("Camera started successfully.");

        return true;


    } catch (error) {

        console.error("Camera error:", error);

        cameraStream = null;

        throw error;

    }

}



// =========================================
// STOP CAMERA
// =========================================

export function stopCamera() {

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => {

            track.stop();

        });

        cameraStream = null;

    }

}



// =========================================
// SWITCH CAMERA
// =========================================

export async function switchCamera(videoElement) {

    // Switch between front and rear cameras
    currentFacingMode =
        currentFacingMode === "user"
            ? "environment"
            : "user";


    // Update camera configuration
    cameraSettings.video.facingMode = currentFacingMode;


    try {

        // Start the newly selected camera
        await startCamera(videoElement);

        console.log(
            "Camera switched to:",
            currentFacingMode
        );

        return true;


    } catch (error) {

        console.error("Unable to switch camera:", error);

        // Restore previous camera selection
        currentFacingMode =
            currentFacingMode === "user"
                ? "environment"
                : "user";

        cameraSettings.video.facingMode = currentFacingMode;

        throw error;

    }

}



// =========================================
// CAMERA INFORMATION
// =========================================

export function getCameraStatus() {

    return {

        active: cameraStream !== null,

        facingMode: currentFacingMode,

        stream: cameraStream

    };

}



// =========================================
// CAMERA CLEANUP
// =========================================

window.addEventListener("pagehide", () => {

    stopCamera();

});
