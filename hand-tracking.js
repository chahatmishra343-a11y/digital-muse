/* =========================================
   LIVING PORTRAIT
   PAGE 06 - HAND TRACKING ENGINE
========================================= */

import {
    HandLandmarker,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";


// =========================================
// CONSTANTS & MODEL PATHS
// =========================================

const WASM_BASE_URL =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";

const HAND_MODEL_URL =
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";


// =========================================
// HAND TRACKING STATE
// =========================================

let visionTasksPromise = null;

let initPromise = null;

let initGeneration = 0;

let handLandmarker = null;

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

async function createHandLandmarkerWithFallback(vision) {

    const baseModelOptions = {
        modelAssetPath: HAND_MODEL_URL
    };

    const detectorOptions = {
        runningMode: "VIDEO",
        numHands: 2
    };

    try {

        const landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
                ...baseModelOptions,
                delegate: "GPU"
            },
            ...detectorOptions
        });

        return { landmarker, delegate: "GPU" };

    } catch (gpuError) {

        console.warn(
            "HandLandmarker GPU delegate unavailable, falling back to CPU:",
            gpuError
        );

        const landmarker = await HandLandmarker.createFromOptions(vision, {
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
// INITIALIZE HAND TRACKER
// =========================================

export async function initializeHandTracking(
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
    if (handLandmarker) {
        trackingActive = true;
        console.log(`Hand tracking reactivated (${activeDelegate}).`);
        return true;
    }

    const currentGen = ++initGeneration;

    initPromise = (async () => {

        try {

            const vision = await getVisionTasks();

            // Abort if stopHandTracking() was called while WASM was loading
            if (currentGen !== initGeneration) {
                return false;
            }

            const { landmarker, delegate } =
                await createHandLandmarkerWithFallback(vision);

            // Clean up immediately if stopped while model was loading
            if (currentGen !== initGeneration) {
                try {
                    landmarker.close();
                } catch (e) {
                    console.warn("Error closing cancelled HandLandmarker:", e);
                }
                return false;
            }

            handLandmarker = landmarker;
            activeDelegate = delegate;
            trackingActive = true;

            console.log(
                `Hand tracking initialized using ${activeDelegate} delegate.`
            );

            return true;

        } catch (error) {

            if (currentGen === initGeneration) {
                trackingActive = false;
                handLandmarker = null;
                activeDelegate = null;
            }

            console.error(
                "Hand tracking initialization failed:",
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
// PER-FRAME HAND DETECTION (DRIVEN BY MAIN LOOP)
// =========================================
// Returns:
//   - handData object when a hand is detected on a new video frame
//   - null when no hand is detected (or tracker/video is not ready)
//   - undefined when the video frame hasn't advanced since last check

export function detectHandFrame(
    videoElement,
    timestamp = performance.now()
) {

    if (!trackingActive || !handLandmarker || !videoElement) {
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

        const results = handLandmarker.detectForVideo(
            videoElement,
            timestamp
        );

        return processHandResults(results);

    } catch (error) {

        console.error("Hand frame detection error:", error);

        if (trackingCallback) {
            trackingCallback(null);
        }

        return null;

    }

}


// =========================================
// GESTURE HELPER: INDEX FINGER POINTING CHECK
// =========================================

function distance2D(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
}

function checkIndexFingerRaised(landmarks) {

    const wrist = landmarks[0];

    // Index finger joints: MCP (5), PIP (6), DIP (7), TIP (8)
    const indexMcp = landmarks[5];
    const indexPip = landmarks[6];
    const indexTip = landmarks[8];

    // Index must be upright in screen space and extended outward from wrist
    const indexUpright =
        indexTip.y < indexPip.y &&
        indexPip.y < indexMcp.y;

    const indexExtended =
        distance2D(wrist, indexTip) > distance2D(wrist, indexPip) * 1.15;

    if (!indexUpright || !indexExtended) {
        return false;
    }

    // Check that middle, ring, and pinky fingers are folded/curled
    // so an open palm wave does not falsely trigger flower blooms
    const otherFingers = [
        { mcp: landmarks[9], pip: landmarks[10], tip: landmarks[12] },  // Middle
        { mcp: landmarks[13], pip: landmarks[14], tip: landmarks[16] }, // Ring
        { mcp: landmarks[17], pip: landmarks[18], tip: landmarks[20] }  // Pinky
    ];

    let curledCount = 0;

    for (const finger of otherFingers) {
        const foldedDown = finger.tip.y > finger.pip.y;
        const tuckedTowardPalm =
            distance2D(wrist, finger.tip) < distance2D(wrist, finger.mcp) * 1.15;

        if (foldedDown || tuckedTowardPalm) {
            curledCount++;
        }
    }

    // Require at least 2 of the 3 other fingers to be clearly curled
    return curledCount >= 2;

}


// =========================================
// PROCESS HAND RESULTS
// =========================================

function processHandResults(results) {

    if (
        !results ||
        !results.landmarks ||
        results.landmarks.length === 0
    ) {

        if (trackingCallback) {
            trackingCallback(null);
        }

        return null;

    }

    // Prefer a hand that is actively raising its index finger if two hands are visible
    let selectedIndex = 0;

    for (let i = 0; i < results.landmarks.length; i++) {
        if (checkIndexFingerRaised(results.landmarks[i])) {
            selectedIndex = i;
            break;
        }
    }

    const landmarks = results.landmarks[selectedIndex];
    const indexFingerTip = landmarks[8];

    const isIndexFingerRaised = checkIndexFingerRaised(landmarks);

    // Fingertip coordinates are normalized (0 to 1)
    const fingertip = {
        x: indexFingerTip.x,
        y: indexFingerTip.y,
        z: indexFingerTip.z
    };

    // Create hand data
    const handData = {
        landmarks,
        fingertip,
        isIndexFingerRaised,
        handedness:
            results.handednesses?.[selectedIndex]?.[0]?.categoryName || "Unknown"
    };

    // Send hand data to main application if callback is registered
    if (trackingCallback) {
        trackingCallback(handData);
    }

    return handData;

}


// =========================================
// GET HAND TRACKING STATUS
// =========================================

export function isHandTrackingActive() {

    return trackingActive && handLandmarker !== null;

}


// =========================================
// STOP HAND TRACKING
// =========================================

export function stopHandTracking() {

    // Invalidate any in-flight initialization
    initGeneration++;

    trackingActive = false;

    lastVideoTime = -1;

    trackingCallback = null;

    if (handLandmarker) {

        try {
            handLandmarker.close();
        } catch (error) {
            console.warn("Error closing HandLandmarker:", error);
        }

        handLandmarker = null;
        activeDelegate = null;

    }

    console.log("Hand tracking stopped.");

}
