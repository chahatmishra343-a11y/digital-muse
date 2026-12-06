
/* =========================================
   LIVING PORTRAIT
   PAGE 08 - FLOWER ENGINE
========================================= */


// =========================================
// FLOWER CONFIGURATION
// =========================================

const FLOWER_CONFIG = {

    petalCount: 8,

    maxPetalSize: 15,

    growthSpeed: 0.025,

    rotationSpeed: 0.002,

    colors: [
        "#E7A6FF",
        "#C28BFF",
        "#FFB8D9",
        "#A7E8FF",
        "#F7C7FF"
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

        this.growth = 0;

        this.rotation = Math.random() * Math.PI * 2;

        this.maxSize =
            FLOWER_CONFIG.maxPetalSize *
            (0.7 + Math.random() * 0.6);

        this.petalCount =
            FLOWER_CONFIG.petalCount;

        this.color =
            FLOWER_CONFIG.colors[
                Math.floor(
                    Math.random() *
                    FLOWER_CONFIG.colors.length
                )
            ];

        this.opacity = 1;

        this.complete = false;

        this.phase = Math.random() * Math.PI * 2;

    }


    // -------------------------------------
    // UPDATE FLOWER
    // -------------------------------------

    update() {

        if (this.growth < 1) {

            this.growth +=
                FLOWER_CONFIG.growthSpeed;

            this.growth = Math.min(
                this.growth,
                1
            );

        }


        this.rotation +=
            FLOWER_CONFIG.rotationSpeed;

        this.phase += 0.025;


        if (this.growth >= 1) {

            this.complete = true;

        }

    }


    // -------------------------------------
    // DRAW PETALS
    // -------------------------------------

    drawPetals(ctx) {

        const petalLength =
            this.maxSize * this.growth;

        const petalWidth =
            this.maxSize * 0.55 * this.growth;


        for (
            let i = 0;
            i < this.petalCount;
            i++
        ) {

            const angle =
                (
                    Math.PI * 2 /
                    this.petalCount
                ) * i;


            ctx.save();

            ctx.rotate(angle + this.rotation);


            ctx.beginPath();

            ctx.ellipse(
                0,
                -petalLength * 0.65,
                petalWidth,
                petalLength,
                0,
                0,
                Math.PI * 2
            );


            ctx.fillStyle = this.color;

            ctx.globalAlpha = this.opacity;

            ctx.shadowBlur = 15;

            ctx.shadowColor = this.color;

            ctx.fill();


            ctx.restore();

        }

    }


    // -------------------------------------
    // DRAW FLOWER CENTER
    // -------------------------------------

    drawCenter(ctx) {

        const centerSize =
            this.maxSize * 0.3 * this.growth;


        ctx.beginPath();

        ctx.arc(
            0,
            0,
            centerSize,
            0,
            Math.PI * 2
        );


        ctx.fillStyle = "#FFE9A8";

        ctx.shadowBlur = 15;

        ctx.shadowColor = "#FFD77A";

        ctx.fill();

    }


    // -------------------------------------
    // DRAW GLOWING PARTICLES
    // -------------------------------------

    drawSparkles(ctx) {

        for (let i = 0; i < 4; i++) {

            const angle =
                this.phase + i * Math.PI / 2;


            const distance =
                this.maxSize * 1.6;


            const sparkleX =
                Math.cos(angle) * distance;

            const sparkleY =
                Math.sin(angle) * distance;


            const sparkleOpacity =
                (
                    Math.sin(this.phase + i) + 1
                ) / 2;


            ctx.beginPath();

            ctx.arc(
                sparkleX,
                sparkleY,
                1.5,
                0,
                Math.PI * 2
            );


            ctx.fillStyle = "#FFFFFF";

            ctx.globalAlpha = sparkleOpacity;

            ctx.fill();

        }

    }


    // -------------------------------------
    // COMPLETE DRAWING
    // -------------------------------------

    draw(ctx) {

        ctx.save();

        ctx.translate(this.x, this.y);


        this.drawSparkles(ctx);

        this.drawPetals(ctx);

        this.drawCenter(ctx);


        ctx.restore();

        ctx.globalAlpha = 1;

        ctx.shadowBlur = 0;

    }

}



// =========================================
// CREATE A FLOWER
// =========================================

export function createFlower(x, y) {

    const flower = new Flower(x, y);

    flowers.push(flower);


    console.log(
        "A new flower has started blooming.",
        x,
        y
    );

}



// =========================================
// UPDATE ALL FLOWERS
// =========================================

export function updateFlowers(ctx) {

    for (const flower of flowers) {

        flower.update();

        flower.draw(ctx);

    }


    // Remove old flowers after a limit
    if (flowers.length > 35) {

        flowers.shift();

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
