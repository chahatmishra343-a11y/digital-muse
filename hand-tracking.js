
/* =========================================
   LIVING PORTRAIT
   PAGE 06 - HAND TRACKING ENGINE
========================================= */

import {
    HandLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";


// =========================================
// HAND TRACKING STATE
// =========================================

let handLandmarker = null;

let trackingActive = false;

let lastVideoTime = -1;

let trackingCallback = null;


// =========================================
// INITIALIZE HAND TRACKER
// =========================================

export async function initializeHandTracking(
    videoElement,
    callback
) {

    try {

        trackingCallback = callback;

        // Load MediaPipe vision engine
        const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );


        // Create hand detector
        handLandmarker = await HandLandmarker.createFromOptions(
            vision,
            {
                baseOptions: {
                    modelAssetPath:
                        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",

                    delegate: "GPU"
                },

                runningMode: "VIDEO",

                numHands: 2
            }
        );


        trackingActive = true;

        console.log("Hand tracking initialized.");

        detectHands(videoElement);

    } catch (error) {

        console.error(
            "Hand tracking initialization failed:",
            error
        );

        throw error;

    }

}



// =========================================
// HAND DETECTION LOOP
// =========================================

function detectHands(videoElement) {

    if (!trackingActive || !handLandmarker) {
        return;
    }


    if (
        videoElement.readyState >= 2 &&
        videoElement.currentTime !== lastVideoTime
    ) {

        lastVideoTime = videoElement.currentTime;

        const results = handLandmarker.detectForVideo(
            videoElement,
            performance.now()
        );


        processHandResults(results);

    }


    requestAnimationFrame(() => {
        detectHands(videoElement);
    });

}



// =========================================
// PROCESS HAND RESULTS
// =========================================

function processHandResults(results) {

    if (
        !results.landmarks ||
        results.landmarks.length === 0
    ) {

        if (trackingCallback) {
            trackingCallback(null);
        }

        return;

    }


    // Get first detected hand
    const landmarks = results.landmarks[0];


    // Index finger landmarks
    const indexFingerTip = landmarks[8];

    const indexFingerBase = landmarks[5];

    const indexFingerMiddle = landmarks[6];


    // Determine whether index finger is raised
    const isIndexFingerRaised =
        indexFingerTip.y < indexFingerMiddle.y &&
        indexFingerMiddle.y < indexFingerBase.y;


    // Fingertip coordinates are normalized (0 to 1)
    const fingertip = {

        x: indexFingerTip.x,

        y: indexFingerTip.y,

        z: indexFingerTip.z

    };


    // Create hand data
    const handData = {

        landmarks: landmarks,

        fingertip: fingertip,

        isIndexFingerRaised: isIndexFingerRaised,

        handedness: results.handednesses?.[0]?.[0]?.categoryName || "Unknown"

    };


    // Send hand data to main application
    if (trackingCallback) {

        trackingCallback(handData);

    }

}



// =========================================
// GET HAND TRACKING STATUS
// =========================================

export function isHandTrackingActive() {

    return trackingActive;

}



// =========================================
// STOP HAND TRACKING
// =========================================

export function stopHandTracking() {

    trackingActive = false;

    lastVideoTime = -1;

    trackingCallback = null;


    if (handLandmarker) {

        handLandmarker.close();

        handLandmarker = null;

    }


    console.log("Hand tracking stopped.");

}
