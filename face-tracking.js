
/* =========================================
   LIVING PORTRAIT
   PAGE 05 - FACE TRACKING ENGINE
========================================= */

import {
    FaceLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";


// =========================================
// FACE TRACKING STATE
// =========================================

let faceLandmarker = null;

let trackingActive = false;

let lastVideoTime = -1;

let trackingCallback = null;


// =========================================
// INITIALIZE FACE TRACKER
// =========================================

export async function initializeFaceTracking(
    videoElement,
    callback
) {

    try {

        trackingCallback = callback;

        // Load MediaPipe vision engine
        const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );


        // Create face landmark detector
        faceLandmarker = await FaceLandmarker.createFromOptions(
            vision,
            {
                baseOptions: {
                    modelAssetPath:
                        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",

                    delegate: "GPU"
                },

                runningMode: "VIDEO",

                numFaces: 1,

                outputFaceBlendshapes: true,

                outputFacialTransformationMatrixes: true
            }
        );


        trackingActive = true;

        console.log("Face tracking initialized.");

        // Begin detecting faces
        detectFace(videoElement);

    } catch (error) {

        console.error(
            "Face tracking initialization failed:",
            error
        );

        throw error;

    }

}



// =========================================
// FACE DETECTION LOOP
// =========================================

function detectFace(videoElement) {

    if (!trackingActive || !faceLandmarker) {
        return;
    }


    if (
        videoElement.readyState >= 2 &&
        videoElement.currentTime !== lastVideoTime
    ) {

        lastVideoTime = videoElement.currentTime;

        const results = faceLandmarker.detectForVideo(
            videoElement,
            performance.now()
        );


        processFaceResults(results);

    }


    requestAnimationFrame(() => {
        detectFace(videoElement);
    });

}



// =========================================
// PROCESS FACE RESULTS
// =========================================

function processFaceResults(results) {

    if (
        !results.faceLandmarks ||
        results.faceLandmarks.length === 0
    ) {

        if (trackingCallback) {
            trackingCallback(null);
        }

        return;

    }


    // Get first detected face
    const landmarks = results.faceLandmarks[0];


    // Get expression data
    const blendshapes =
        results.faceBlendshapes?.[0]?.categories || [];


    // Convert blendshapes into readable values
    const expressions = {};

    blendshapes.forEach(shape => {

        expressions[shape.categoryName] = shape.score;

    });


    // Detect smile
    const smileScore = Math.max(
        expressions.mouthSmileLeft || 0,
        expressions.mouthSmileRight || 0
    );


    const isSmiling = smileScore > 0.45;


    // Detect blinking
    const leftBlink =
        expressions.eyeBlinkLeft || 0;

    const rightBlink =
        expressions.eyeBlinkRight || 0;


    const isBlinking =
        leftBlink > 0.55 &&
        rightBlink > 0.55;


    // Detect mouth opening
    const mouthOpen =
        expressions.jawOpen || 0;


    // Create face data object
    const faceData = {

        landmarks: landmarks,

        expressions: expressions,

        smileScore: smileScore,

        isSmiling: isSmiling,

        isBlinking: isBlinking,

        mouthOpen: mouthOpen

    };


    // Send data to main application
    if (trackingCallback) {

        trackingCallback(faceData);

    }

}



// =========================================
// GET FACE TRACKING STATUS
// =========================================

export function isFaceTrackingActive() {

    return trackingActive;

}



// =========================================
// STOP FACE TRACKING
// =========================================

export function stopFaceTracking() {

    trackingActive = false;

    lastVideoTime = -1;

    trackingCallback = null;


    if (faceLandmarker) {

        faceLandmarker.close();

        faceLandmarker = null;

    }


    console.log("Face tracking stopped.");

}
