/* =========================================
   LIVING PORTRAIT
   PAGE 05 - FACE TRACKING ENGINE
========================================= */

import {
    FaceLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";


// =========================================
// CONSTANTS & MODEL PATHS
// =========================================

const WASM_BASE_URL =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";

const FACE_MODEL_URL =
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";


// =========================================
// FACE TRACKING STATE
// =========================================

let visionTasksPromise = null;

let initPromise = null;

let initGeneration = 0;

let faceLandmarker = null;

let trackingActive = false;

let lastVideoTime = -1;

let trackingCallback = null;

let activeDelegate = null;


// =========================================
// LOAD VISION RUNTIME (CACHED)
// =========================================

function getVisionTasks() {

    if (!visionTasksPromise) {

        visionTasksPromise = FilesetResolver.forVisionTasks(WASM_BASE_URL)
            .catch((error) => {
                visionTasksPromise = null;
                throw error;
            });

    }

    return visionTasksPromise;

}


// =========================================
// CREATE LANDMARKER WITH GPU -> CPU FALLBACK
// =========================================

async function createFaceLandmarkerWithFallback(vision) {

    const baseModelOptions = {
        modelAssetPath: FACE_MODEL_URL
    };

    const detectorOptions = {
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true
    };

    try {

        const landmarker = await FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
                ...baseModelOptions,
                delegate: "GPU"
            },
            ...detectorOptions
        });

        return { landmarker, delegate: "GPU" };

    } catch (gpuError) {

        console.warn(
            "FaceLandmarker GPU delegate unavailable, falling back to CPU:",
            gpuError
        );

        const landmarker = await FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
                ...baseModelOptions,
                delegate: "CPU"
            },
            ...detectorOptions
        });

        return { landmarker, delegate: "CPU" };

    }

}


// =========================================
// INITIALIZE FACE TRACKER
// =========================================

export async function initializeFaceTracking(
    videoElement,
    callback = null
) {

    trackingCallback = typeof callback === "function" ? callback : null;
    lastVideoTime = -1;

    // Share in-flight initialization if already loading
    if (initPromise) {
        return initPromise;
    }

    // Reuse existing detector if already loaded
    if (faceLandmarker) {
        trackingActive = true;
        console.log(`Face tracking reactivated (${activeDelegate}).`);
        return true;
    }

    const currentGen = ++initGeneration;

    initPromise = (async () => {

        try {

            const vision = await getVisionTasks();

            // Abort if stopFaceTracking() was called while WASM was loading
            if (currentGen !== initGeneration) {
                return false;
            }

            const { landmarker, delegate } =
                await createFaceLandmarkerWithFallback(vision);

            // Clean up immediately if stopped while model was loading
            if (currentGen !== initGeneration) {
                try {
                    landmarker.close();
                } catch (e) {
                    console.warn("Error closing cancelled FaceLandmarker:", e);
                }
                return false;
            }

            faceLandmarker = landmarker;
            activeDelegate = delegate;
            trackingActive = true;

            console.log(
                `Face tracking initialized using ${activeDelegate} delegate.`
            );

            return true;

        } catch (error) {

            if (currentGen === initGeneration) {
                trackingActive = false;
                faceLandmarker = null;
                activeDelegate = null;
            }

            console.error(
                "Face tracking initialization failed:",
                error
            );

            throw error;

        } finally {

            initPromise = null;

        }

    })();

    return initPromise;

}


// =========================================
// PER-FRAME FACE DETECTION (DRIVEN BY MAIN LOOP)
// =========================================
// Returns:
//   - faceData object when a face is detected on a new video frame
//   - null when no face is detected (or tracker/video is not ready)
//   - undefined when the video frame hasn't advanced since last check

export function detectFaceFrame(
    videoElement,
    timestamp = performance.now()
) {

    if (!trackingActive || !faceLandmarker || !videoElement) {
        return null;
    }

    // Ensure video frame is ready and has valid dimensions
    if (
        videoElement.readyState < 2 ||
        videoElement.videoWidth === 0 ||
        videoElement.videoHeight === 0
    ) {
        return null;
    }

    // Skip duplicate inference if camera hasn't produced a new frame yet
    if (videoElement.currentTime === lastVideoTime) {
        return undefined;
    }

    lastVideoTime = videoElement.currentTime;

    try {

        const results = faceLandmarker.detectForVideo(
            videoElement,
            timestamp
        );

        return processFaceResults(results);

    } catch (error) {

        console.error("Face frame detection error:", error);

        if (trackingCallback) {
            trackingCallback(null);
        }

        return null;

    }

}


// =========================================
// PROCESS FACE RESULTS
// =========================================

function processFaceResults(results) {

    if (
        !results ||
        !results.faceLandmarks ||
        results.faceLandmarks.length === 0
    ) {

        if (trackingCallback) {
            trackingCallback(null);
        }

        return null;

    }

    // Get first detected face
    const landmarks = results.faceLandmarks[0];

    // Get expression data
    const blendshapes =
        results.faceBlendshapes?.[0]?.categories || [];

    // Convert blendshapes into readable values
    const expressions = {};

    blendshapes.forEach((shape) => {
        expressions[shape.categoryName] = shape.score;
    });

    // Detect smile
    const smileScore = Math.max(
        expressions.mouthSmileLeft || 0,
        expressions.mouthSmileRight || 0
    );

    const isSmiling = smileScore > 0.45;

    // Detect blinking
    const leftBlink = expressions.eyeBlinkLeft || 0;
    const rightBlink = expressions.eyeBlinkRight || 0;

    const isBlinking =
        leftBlink > 0.55 &&
        rightBlink > 0.55;

    // Detect mouth opening
    const mouthOpen = expressions.jawOpen || 0;

    // Create face data object
    const faceData = {
        landmarks,
        expressions,
        smileScore,
        isSmiling,
        isBlinking,
        mouthOpen
    };

    // Send data to main application if callback is registered
    if (trackingCallback) {
        trackingCallback(faceData);
    }

    return faceData;

}


// =========================================
// GET FACE TRACKING STATUS
// =========================================

export function isFaceTrackingActive() {

    return trackingActive && faceLandmarker !== null;

}


// =========================================
// STOP FACE TRACKING
// =========================================

export function stopFaceTracking() {

    // Invalidate any in-flight initialization
    initGeneration++;

    trackingActive = false;

    lastVideoTime = -1;

    trackingCallback = null;

    if (faceLandmarker) {

        try {
            faceLandmarker.close();
        } catch (error) {
            console.warn("Error closing FaceLandmarker:", error);
        }

        faceLandmarker = null;
        activeDelegate = null;

    }

    console.log("Face tracking stopped.");

}
