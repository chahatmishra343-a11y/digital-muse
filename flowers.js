/* =========================================
   LIVING PORTRAIT
   PAGE 08 - FLOWER ENGINE
========================================= */


// =========================================
// FLOWER CONFIGURATION
// =========================================

const FLOWER_CONFIG = {

    maxActiveFlowers: 24,

    petalCount: 8,

    maxPetalSize: 18,

    growthSpeed: 0.032,

    rotationSpeed: 0.004,

    minHoldFrames: 110,

    maxHoldFrames: 165,

    fadeSpeed: 0.016,

    colors: [
        "#E7A6FF", // Soft Orchid Violet
        "#C28BFF", // Luminous Amethyst
        "#FFB8D9", // Rose Quartz Petal
        "#A7E8FF", // Celestial Turquoise
        "#F7C7FF"  // Pale Lilac Glow
    ]

};


// =========================================
// FLOWER STORAGE
// =========================================

let flowers = [];


// =========================================
// FLOWER CLASS
// =========================================

class Flower {

    constructor(x, y) {

        this.x = x;
        this.y = y;

        // Subtle upward botanical drift
        this.vx = (Math.random() - 0.5) * 0.22;
        this.vy = -0.15 - Math.random() * 0.15;

        this.growth = 0;

        this.rotation = Math.random() * Math.PI * 2;

        this.rotationDir = Math.random() < 0.5 ? 1 : -1;

        this.maxSize =
            FLOWER_CONFIG.maxPetalSize *
            (0.8 + Math.random() * 0.5);

        this.petalCount = FLOWER_CONFIG.petalCount;

        this.color =
            FLOWER_CONFIG.colors[
                Math.floor(
                    Math.random() *
                    FLOWER_CONFIG.colors.length
                )
            ];

        this.opacity = 1;

        this.age = 0;

        this.holdDuration =
            FLOWER_CONFIG.minHoldFrames +
            Math.floor(
                Math.random() *
                (FLOWER_CONFIG.maxHoldFrames - FLOWER_CONFIG.minHoldFrames)
            );

        this.expired = false;

        this.phase = Math.random() * Math.PI * 2;

    }


    // -------------------------------------
    // UPDATE FLOWER LIFECYCLE
    // -------------------------------------

    update() {

        this.age++;

        // Elastic ease-out unfurling
        if (this.growth < 1) {
            this.growth = Math.min(
                1,
                this.growth + FLOWER_CONFIG.growthSpeed
            );
        }

        // Gentle drift and rotation
        this.x += this.vx;
        this.y += this.vy;

        this.rotation +=
            FLOWER_CONFIG.rotationSpeed * this.rotationDir;

        this.phase += 0.03;

        // Fade out gracefully after hold duration
        if (this.age > this.holdDuration) {
            this.opacity -= FLOWER_CONFIG.fadeSpeed;

            if (this.opacity <= 0) {
                this.opacity = 0;
                this.expired = true;
            }
        }

    }


    // -------------------------------------
    // EASED BLOOM SCALE
    // -------------------------------------

    getEasedScale() {

        // Cubic ease-out for organic petal unfurling
        return 1 - Math.pow(1 - this.growth, 3);

    }


    // -------------------------------------
    // DRAW SOFT AMBIENT AURA (NO SHADOWBLUR)
    // -------------------------------------

    drawAura(ctx, scale) {

        const auraRadius = this.maxSize * 2.1 * scale;

        if (auraRadius <= 0.5) return;

        ctx.save();
        ctx.globalAlpha = this.opacity * 0.16;
        ctx.fillStyle = this.color;

        ctx.beginPath();
        ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

    }


    // -------------------------------------
    // DRAW LAYERED PETALS
    // -------------------------------------

    drawPetals(ctx, scale) {

        const petalLength = this.maxSize * scale;
        const petalWidth = this.maxSize * 0.52 * scale;

        if (petalLength <= 0.5) return;

        const stepAngle = (Math.PI * 2) / this.petalCount;

        // Outer petal ring
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.opacity * 0.82;

        for (let i = 0; i < this.petalCount; i++) {

            const angle = stepAngle * i + this.rotation;

            ctx.save();
            ctx.rotate(angle);

            ctx.beginPath();
            ctx.ellipse(
                0,
                -petalLength * 0.68,
                petalWidth,
                petalLength,
                0,
                0,
                Math.PI * 2
            );
            ctx.fill();

            ctx.restore();

        }

        // Inner delicate corolla layer (offset half-step)
        ctx.globalAlpha = this.opacity * 0.55;

        for (let i = 0; i < this.petalCount; i++) {

            const angle =
                stepAngle * (i + 0.5) - this.rotation * 0.6;

            ctx.save();
            ctx.rotate(angle);

            ctx.beginPath();
            ctx.ellipse(
                0,
                -petalLength * 0.42,
                petalWidth * 0.65,
                petalLength * 0.62,
                0,
                0,
                Math.PI * 2
            );
            ctx.fill();

            ctx.restore();

        }

        ctx.restore();

    }


    // -------------------------------------
    // DRAW LUMINOUS FLOWER CENTER
    // -------------------------------------

    drawCenter(ctx, scale) {

        const centerSize = this.maxSize * 0.28 * scale;

        if (centerSize <= 0.3) return;

        ctx.save();

        // Warm golden halo
        ctx.globalAlpha = this.opacity * 0.45;
        ctx.fillStyle = "#FFD77A";
        ctx.beginPath();
        ctx.arc(0, 0, centerSize * 1.65, 0, Math.PI * 2);
        ctx.fill();

        // Bright stamen core
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = "#FFF4CC";
        ctx.beginPath();
        ctx.arc(0, 0, centerSize, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

    }


    // -------------------------------------
    // DRAW ORBITING POLLEN SPARKLES
    // -------------------------------------

    drawSparkles(ctx, scale) {

        ctx.save();
        ctx.fillStyle = "#FFFFFF";

        for (let i = 0; i < 5; i++) {

            const angle =
                this.phase + (i * Math.PI * 2) / 5;

            const distance =
                this.maxSize * (1.35 + scale * 0.45);

            const sparkleX = Math.cos(angle) * distance;
            const sparkleY = Math.sin(angle) * distance;

            const twinkle =
                (Math.sin(this.phase * 1.6 + i * 1.3) + 1) * 0.5;

            ctx.globalAlpha = this.opacity * twinkle * 0.85;

            ctx.beginPath();
            ctx.arc(sparkleX, sparkleY, 1.3, 0, Math.PI * 2);
            ctx.fill();

        }

        ctx.restore();

    }


    // -------------------------------------
    // COMPLETE DRAWING
    // -------------------------------------

    draw(ctx) {

        if (this.expired || this.opacity <= 0) return;

        const scale = this.getEasedScale();

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.globalCompositeOperation = "lighter";

        this.drawAura(ctx, scale);
        this.drawSparkles(ctx, scale);
        this.drawPetals(ctx, scale);
        this.drawCenter(ctx, scale);

        ctx.restore();

    }

}


// =========================================
// CREATE A FLOWER
// =========================================

export function createFlower(x, y) {

    const flower = new Flower(x, y);

    flowers.push(flower);

    // If cap exceeded, accelerate fade-out on oldest bloom instead of popping it
    if (flowers.length > FLOWER_CONFIG.maxActiveFlowers) {
        const oldest = flowers[0];
        if (oldest && oldest.age < oldest.holdDuration) {
            oldest.holdDuration = oldest.age;
        }
    }

}


// =========================================
// UPDATE ALL FLOWERS
// =========================================

export function updateFlowers(ctx) {

    for (let i = 0; i < flowers.length; i++) {
        flowers[i].update();
        flowers[i].draw(ctx);
    }

    // Remove flowers that have fully dissolved
    if (flowers.length > 0) {
        flowers = flowers.filter((flower) => !flower.expired);
    }

}


// =========================================
// CLEAR FLOWERS
// =========================================

export function clearFlowers() {

    flowers = [];

}


// =========================================
// GET FLOWER COUNT
// =========================================

export function getFlowerCount() {

    return flowers.length;

}


// =========================================
// RESET FLOWER ENGINE
// =========================================

export function resetFlowerEngine() {

    flowers = [];

}
