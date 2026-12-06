/* =========================================
   LIVING PORTRAIT
   A FACE MADE OF LIGHT
   PAGE 03 - MAIN CONTROLLER
========================================= */

import {
    startCamera,
    stopCamera,
    switchCamera,
    getCameraStatus
} from "./camera.js";

import {
    initializeFaceTracking,
    detectFaceFrame,
    stopFaceTracking
} from "./face-tracking.js";

import {
    initializeHandTracking,
    detectHandFrame,
    stopHandTracking
} from "./hand-tracking.js";

import {
    initializeParticles,
    resizeParticleField,
    updateFaceParticles,
    setSmileIntensity,
    setMirrorMode,
    updateParticles,
    animateParticles,
    getParticleCount,
    resetParticles
} from "./particles.js";

import {
    createFlower,
    updateFlowers,
    resetFlowerEngine
} from "./flowers.js";


// =========================================
// DOM ELEMENTS
// =========================================

const canvas = document.getElementById("portraitCanvas");
const ctx = canvas.getContext("2d");

const video = document.getElementById("cameraFeed");

const startButton = document.getElementById("startButton");
const stopButton = document.getElementById("stopButton");
const switchCameraButton = document.getElementById("switchCameraButton");

const statusText = document.getElementById("statusText");
const statusDot = document.querySelector(".status-dot");
const expressionText = document.getElementById("expressionText");

const cameraPlaceholder = document.getElementById("cameraPlaceholder");
const canvasMessage = document.getElementById("canvasMessage");

const faceStatus = document.getElementById("faceStatus");
const handStatus = document.getElementById("handStatus");

const particleCount = document.getElementById("particleCount");


// =========================================
// FLOWER GESTURE CONFIGURATION
// =========================================

const FLOWER_TRIGGER_CONFIG = {
    cooldownMs: 650,
    dragCooldownMs: 320,
    minMoveDistancePx: 42
};


// =========================================
// APPLICATION STATE
// =========================================

const appState = {
    running: false,
    starting: false,
    sessionToken: 0,
    cameraActive: false,
    mirrored: true,
    faceDetected: false,
    handDetected: false,
    expression: "WAITING FOR YOU",
    animationFrame: null,

    // Flower gesture tracking state
    wasIndexRaised: false,
    lastFlowerTime: 0,
    lastFlowerX: null,
    lastFlowerY: null
};


// =========================================
// CANVAS SETUP
// =========================================

function resizeCanvas() {

    const rect = canvas.getBoundingClientRect();

    if (rect.width === 0 || rect.height === 0) return;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(rect.width * pixelRatio);
    canvas.height = Math.round(rect.height * pixelRatio);

    ctx.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
    );

    if (appState.running) {
        resizeParticleField(rect.width, rect.height);
    }

}


window.addEventListener("resize", resizeCanvas);


// =========================================
// USER INTERFACE HELPERS
// =========================================

function updateStatus(message, isActive = false) {

    statusText.textContent = message;

    if (statusDot) {
        statusDot.style.background = isActive ? "#50f0dc" : "#77758b";
        statusDot.style.boxShadow = isActive
            ? "0 0 10px rgba(80, 240, 220, 0.75)"
            : "none";
    }

}


function updateExpression(expression) {

    const formatted = expression.toUpperCase();

    if (appState.expression === formatted) return;

    appState.expression = formatted;
    expressionText.textContent = formatted;

}


function updateTrackingStatus(face, hand) {

    if (appState.faceDetected !== face) {
        appState.faceDetected = face;
        faceStatus.textContent = face ? "DETECTED" : "NOT DETECTED";
    }

    if (appState.handDetected !== hand) {
        appState.handDetected = hand;
        handStatus.textContent = hand ? "DETECTED" : "NOT DETECTED";
    }

}


function syncMirroringWithCamera() {

    const { facingMode } = getCameraStatus();
    const isFrontCamera = facingMode !== "environment";

    appState.mirrored = isFrontCamera;
    setMirrorMode(isFrontCamera);

    // Toggle class for CSS preview mirroring (handled in style.css)
    video.classList.toggle("rear-camera", !isFrontCamera);

}


function showCamera() {

    video.style.display = "block";
    cameraPlaceholder.style.display = "none";

}


function hideCamera() {

    video.style.display = "none";
    cameraPlaceholder.style.display = "flex";

}


// =========================================
// PROCESS PER-FRAME FACE & HAND DATA
// =========================================

function handleFaceResult(faceData) {

    // undefined means video frame hasn't changed yet; keep current state
    if (faceData === undefined) {
        return;
    }

    if (!faceData) {
        updateTrackingStatus(false, appState.handDetected);
        setSmileIntensity(0);
        updateExpression("SCANNING");
        return;
    }

    updateTrackingStatus(true, appState.handDetected);

    // Drive particle reconstruction & smooth smile color shift
    updateFaceParticles(faceData.landmarks);
    setSmileIntensity(faceData.smileScore);

    if (faceData.isSmiling) {
        updateExpression("SMILING");
    } else if (faceData.isBlinking) {
        updateExpression("BLINKING");
    } else {
        updateExpression("NEUTRAL");
    }

}


function handleHandResult(handData, canvasWidth, canvasHeight, now) {

    // undefined means video frame hasn't changed yet; keep current state
    if (handData === undefined) {
        return;
    }

    if (!handData) {
        updateTrackingStatus(appState.faceDetected, false);
        appState.wasIndexRaised = false;
        return;
    }

    updateTrackingStatus(appState.faceDetected, true);

    if (!handData.isIndexFingerRaised || !handData.fingertip) {
        appState.wasIndexRaised = false;
        return;
    }

    // Map normalized fingertip coordinates to portrait canvas
    const tipX =
        (appState.mirrored
            ? 1 - handData.fingertip.x
            : handData.fingertip.x) * canvasWidth;

    const tipY = handData.fingertip.y * canvasHeight;

    const timeSinceLastBloom = now - appState.lastFlowerTime;
    const isNewRaiseGesture = !appState.wasIndexRaised;

    const movedDistance =
        appState.lastFlowerX !== null && appState.lastFlowerY !== null
            ? Math.hypot(tipX - appState.lastFlowerX, tipY - appState.lastFlowerY)
            : Infinity;

    const canBloomOnRaise =
        isNewRaiseGesture &&
        timeSinceLastBloom >= FLOWER_TRIGGER_CONFIG.dragCooldownMs;

    const canBloomOnMove =
        !isNewRaiseGesture &&
        timeSinceLastBloom >= FLOWER_TRIGGER_CONFIG.cooldownMs &&
        movedDistance >= FLOWER_TRIGGER_CONFIG.minMoveDistancePx;

    if (canBloomOnRaise || canBloomOnMove) {
        createFlower(tipX, tipY);
        appState.lastFlowerTime = now;
        appState.lastFlowerX = tipX;
        appState.lastFlowerY = tipY;
    }

    appState.wasIndexRaised = true;

}


// =========================================
// MAIN UNIFIED ANIMATION LOOP
// =========================================

function animationLoop(timestamp = performance.now()) {

    if (!appState.running) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Clear and paint dark cinematic backdrop
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#050509";
    ctx.fillRect(0, 0, width, height);

    // Run face and hand inference on new video frames
    const faceData = detectFaceFrame(video, timestamp);
    handleFaceResult(faceData);

    const handData = detectHandFrame(video, timestamp);
    handleHandResult(handData, width, height, timestamp);

    // Render particle portrait & constellation lines
    updateParticles(ctx, width, height);
    animateParticles(ctx);

    // Render blooming finger-triggered flowers
    updateFlowers(ctx);

    appState.animationFrame = requestAnimationFrame(animationLoop);

}


// =========================================
// START EXPERIENCE
// =========================================

async function startExperience() {

    if (appState.running || appState.starting) return;

    const currentSession = ++appState.sessionToken;
    appState.starting = true;

    try {

        updateStatus("STARTING CAMERA...");

        startButton.disabled = true;
        stopButton.disabled = false;

        // 1. Start live camera
        const cameraStarted = await startCamera(video);

        if (currentSession !== appState.sessionToken) {
            stopCamera();
            return;
        }

        if (!cameraStarted) {
            throw new Error("Camera could not start.");
        }

        appState.cameraActive = true;
        syncMirroringWithCamera();
        showCamera();

        // 2. Prepare canvas & initialize 1,800 particles
        resizeCanvas();
        initializeParticles(canvas.clientWidth, canvas.clientHeight);
        particleCount.textContent = `${getParticleCount()} PARTICLES`;

        // 3. Load MediaPipe Face & Hand Landmarkers in parallel
        updateStatus("LOADING AI MODELS...");

        const [faceReady, handReady] = await Promise.all([
            initializeFaceTracking(video),
            initializeHandTracking(video)
        ]);

        if (currentSession !== appState.sessionToken || !faceReady || !handReady) {
            return;
        }

        // 4. Launch unified render & tracking loop
        appState.running = true;
        appState.wasIndexRaised = false;
        appState.lastFlowerTime = 0;
        appState.lastFlowerX = null;
        appState.lastFlowerY = null;

        canvasMessage.style.display = "none";

        updateStatus("SYSTEM ACTIVE", true);
        updateExpression("SCANNING");

        animationLoop();

    } catch (error) {

        console.error("Experience startup failed:", error);

        if (currentSession === appState.sessionToken) {
            stopExperience();
            updateStatus("STARTUP FAILED", false);

            alert(
                "Unable to start Living Portrait. Please check camera permission and try again."
            );
        }

    } finally {

        appState.starting = false;

    }

}


// =========================================
// STOP EXPERIENCE
// =========================================

function stopExperience() {

    // Invalidate any in-flight startup sequence
    appState.sessionToken++;
    appState.running = false;
    appState.starting = false;

    if (appState.animationFrame) {
        cancelAnimationFrame(appState.animationFrame);
        appState.animationFrame = null;
    }

    stopFaceTracking();
    stopHandTracking();
    stopCamera();

    resetParticles();
    resetFlowerEngine();

    appState.cameraActive = false;
    appState.faceDetected = false;
    appState.handDetected = false;
    appState.wasIndexRaised = false;
    appState.lastFlowerTime = 0;
    appState.lastFlowerX = null;
    appState.lastFlowerY = null;

    updateTrackingStatus(false, false);
    updateStatus("SYSTEM STANDBY", false);
    updateExpression("WAITING FOR YOU");

    hideCamera();

    canvasMessage.style.display = "flex";

    startButton.disabled = false;
    stopButton.disabled = true;

    particleCount.textContent = "0 PARTICLES";

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    ctx.clearRect(0, 0, width, height);

}


// =========================================
// CAMERA SWITCHING
// =========================================

async function handleCameraSwitch() {

    if (!appState.cameraActive || appState.starting) return;

    try {

        switchCameraButton.disabled = true;
        updateStatus("SWITCHING CAMERA...", true);

        await switchCamera(video);

        syncMirroringWithCamera();

        updateStatus("SYSTEM ACTIVE", true);

    } catch (error) {

        console.error("Camera switch failed:", error);

        updateStatus("CAMERA SWITCH FAILED", true);

    } finally {

        switchCameraButton.disabled = false;

    }

}


// =========================================
// BUTTON EVENTS
// =========================================

startButton.addEventListener("click", startExperience);
stopButton.addEventListener("click", stopExperience);
switchCameraButton.addEventListener("click", handleCameraSwitch);


// =========================================
// PUBLIC INTERACTION HOOKS
// =========================================

export function handleSmileDetected() {
    setSmileIntensity(1);
    updateExpression("SMILING");
}

export function handleNeutralExpression() {
    setSmileIntensity(0);
    updateExpression("NEUTRAL");
}

export function handleFingerFlower(x, y) {
    createFlower(x, y);
}


// =========================================
// INITIALIZE APPLICATION
// =========================================

resizeCanvas();

updateStatus("SYSTEM STANDBY", false);

updateExpression("WAITING FOR YOU");

console.log(
    "%c LIVING PORTRAIT ",
    "background:#bd8cff;color:#100818;padding:8px;font-weight:bold;"
);

console.log("Application initialized successfully.");
