
/* =========================================
   LIVING PORTRAIT
   A FACE MADE OF LIGHT
   PAGE 03 - MAIN CONTROLLER
========================================= */

import { startCamera, stopCamera, switchCamera } from "./camera.js";

import { initializeFaceTracking, stopFaceTracking } 
    from "./face-tracking.js";

import { initializeHandTracking, stopHandTracking } 
    from "./hand-tracking.js";

import { initializeParticles, animateParticles, updateParticles } 
    from "./particles.js";

import { createFlower, updateFlowers } 
    from "./flowers.js";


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
const expressionText = document.getElementById("expressionText");

const cameraPlaceholder = document.getElementById("cameraPlaceholder");
const canvasMessage = document.getElementById("canvasMessage");

const faceStatus = document.getElementById("faceStatus");
const handStatus = document.getElementById("handStatus");

const particleCount = document.getElementById("particleCount");


// =========================================
// APPLICATION STATE
// =========================================

const appState = {
    running: false,
    cameraActive: false,
    faceDetected: false,
    handDetected: false,
    expression: "WAITING",
    animationFrame: null
};


// =========================================
// CANVAS SETUP
// =========================================

function resizeCanvas() {

    const rect = canvas.getBoundingClientRect();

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
        initializeParticles(canvas.clientWidth, canvas.clientHeight);
    }
}


window.addEventListener("resize", resizeCanvas);


// =========================================
// USER INTERFACE
// =========================================

function updateStatus(message) {
    statusText.textContent = message;
}


function updateExpression(expression) {

    appState.expression = expression;

    expressionText.textContent = expression.toUpperCase();
}


function updateTrackingStatus(face, hand) {

    appState.faceDetected = face;
    appState.handDetected = hand;

    faceStatus.textContent = face ? "DETECTED" : "NOT DETECTED";

    handStatus.textContent = hand ? "DETECTED" : "NOT DETECTED";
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
// MAIN ANIMATION LOOP
// =========================================

function animationLoop() {

    if (!appState.running) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    // Dark background
    ctx.fillStyle = "#050509";
    ctx.fillRect(0, 0, width, height);

    // Update and draw particles
    updateParticles(ctx, width, height);

    animateParticles(ctx);

    // Update and draw flowers
    updateFlowers(ctx);

    appState.animationFrame = requestAnimationFrame(animationLoop);
}


// =========================================
// START EXPERIENCE
// =========================================

async function startExperience() {

    if (appState.running) return;

    try {

        updateStatus("INITIALIZING...");

        startButton.disabled = true;

        // Start live camera
        const cameraStarted = await startCamera(video);

        if (!cameraStarted) {
            throw new Error("Camera could not start.");
        }

        appState.cameraActive = true;

        showCamera();

        // Prepare canvas
        resizeCanvas();

        // Initialize particle system
        initializeParticles(
            canvas.clientWidth,
            canvas.clientHeight
        );

        // Initialize face tracking
        await initializeFaceTracking(
            video,
            (faceData) => {

                if (faceData) {

                    updateTrackingStatus(
                        true,
                        appState.handDetected
                    );

                    // Future connection:
                    // Face landmarks will control particles.
                    // Smile will change particle colours.
                }

            }
        );

        // Initialize hand tracking
        await initializeHandTracking(
            video,
            (handData) => {

                if (handData) {

                    updateTrackingStatus(
                        appState.faceDetected,
                        true
                    );

                    // Future connection:
                    // Fingertip position will create flowers.
                }

            }
        );

        appState.running = true;

        canvasMessage.style.display = "none";

        updateStatus("SYSTEM ACTIVE");

        updateExpression("SCANNING");

        startButton.disabled = true;
        stopButton.disabled = false;

        particleCount.textContent = "PARTICLE SYSTEM ACTIVE";

        animationLoop();

    } catch (error) {

        console.error("Experience startup failed:", error);

        updateStatus("STARTUP FAILED");

        stopExperience();

        alert(
            "Unable to start Living Portrait. Please check camera permission and try again."
        );

    }

}


// =========================================
// STOP EXPERIENCE
// =========================================

function stopExperience() {

    appState.running = false;

    if (appState.animationFrame) {

        cancelAnimationFrame(appState.animationFrame);

        appState.animationFrame = null;
    }

    stopFaceTracking();

    stopHandTracking();

    stopCamera();

    appState.cameraActive = false;
    appState.faceDetected = false;
    appState.handDetected = false;

    updateTrackingStatus(false, false);

    updateStatus("SYSTEM STANDBY");

    updateExpression("WAITING FOR YOU");

    hideCamera();

    canvasMessage.style.display = "flex";

    startButton.disabled = false;
    stopButton.disabled = true;

    particleCount.textContent = "0 PARTICLES";

    ctx.clearRect(0, 0, canvas.width, canvas.height);

}


// =========================================
// CAMERA SWITCHING
// =========================================

async function handleCameraSwitch() {

    if (!appState.cameraActive) return;

    try {

        updateStatus("SWITCHING CAMERA...");

        await switchCamera(video);

        updateStatus("SYSTEM ACTIVE");

    } catch (error) {

        console.error("Camera switch failed:", error);

        updateStatus("CAMERA SWITCH FAILED");
    }

}


// =========================================
// BUTTON EVENTS
// =========================================

startButton.addEventListener(
    "click",
    startExperience
);

stopButton.addEventListener(
    "click",
    stopExperience
);

switchCameraButton.addEventListener(
    "click",
    handleCameraSwitch
);


// =========================================
// FUTURE INTERACTION HOOKS
// =========================================

export function handleSmileDetected() {

    updateExpression("SMILING");

}


export function handleNeutralExpression() {

    updateExpression("NEUTRAL");

}


export function handleFingerFlower(x, y) {

    createFlower(x, y);

}


// =========================================
// INITIALIZE APPLICATION
// =========================================

resizeCanvas();

updateStatus("SYSTEM STANDBY");

updateExpression("WAITING FOR YOU");

console.log(
    "%c LIVING PORTRAIT ",
    "background:#bd8cff;color:#100818;padding:8px;font-weight:bold;"
);

console.log("Application initialized successfully.");
