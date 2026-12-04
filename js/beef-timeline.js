(() => {
    const character = document.getElementById("timeline-character");
    const characterFrameElement = document.getElementById("timeline-character-frame");
    const dialogue = document.getElementById("timeline-dialogue");
    const timelineProps = document.getElementById("timeline-props");
    const placeBack = document.getElementById("place-back");
    const placeFront = document.getElementById("place-front");
    const placeEnd = document.getElementById("place-end");
    const truck = document.getElementById("timeline-truck");
    const cow = document.getElementById("timeline-cow");
    const product = document.getElementById("timeline-product");
    const screen = document.getElementById("beef-timeline");
    const status = document.getElementById("timeline-status");
    const completionActions = document.getElementById("timeline-complete-actions");
    const completionMessage = document.getElementById("timeline-completion-message");
    const selectedGuide = window.GUIDE_SELECTION.getSelectedCharacter();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const truckSprites = {
        blue: {
            stationary: "timeline/vehicle/small_haul_blue.png",
            moving: "timeline/vehicle/small_haul_blue_exhaust.png",
            alt: "Blue delivery truck"
        },
        red: {
            stationary: "timeline/vehicle/large_haul_red.png",
            moving: "timeline/vehicle/large_haul_red_exhaust.png",
            alt: "Red delivery truck"
        }
    };
    const sceneLines = [
        [1, 2, 3],
        [4, 5, 6, 7],
        [8, 9, 10, 11, 12],
        [13],
        [14, 15],
        [16],
        [17, 18],
        [19, 20],
        [21],
        [23, 24, 25],
        [26, 27, 28]
    ];
    const protectedDialogueLines = new Set([20, 26]);
    const protectedLineHoldMs = 800;
    const steakProps = [
        {file: "timeline/item/steak.png", left: "26%", bottom: "47%", size: "24cqw"},
        {file: "timeline/item/steak.png", left: "50%", bottom: "47%", size: "24cqw", delay: 180}
    ];
    const cowClusterProps = [
        {
            file: "protein-images/cow/cow-right.png",
            left: "40%",
            bottom: "45%",
            size: "8.75cqw",
            effect: "fade",
            delay: 0
        },
        ...Array.from({length: 20}, (_, index) => ({
            file: "protein-images/cow/cow-right.png",
            left: `${58 + index % 5 * 6}%`,
            bottom: `${34 + Math.floor(index / 5) * 5.5}%`,
            size: "7.875cqw",
            effect: "fade",
            delay: 1700 + index * 125
        }))
    ];
    const timelinePropsByLine = {
        4: [
            {file: "timeline/item/grass.png", left: "54%", bottom: "15%", size: "7.5cqw", effect: "fade"},
            {file: "timeline/item/grass.png", left: "59%", bottom: "15%", size: "7.5cqw", effect: "fade", delay: 400},
            {file: "timeline/item/grass.png", left: "64%", bottom: "15%", size: "7.5cqw", effect: "fade", delay: 800},
            {file: "timeline/item/grass.png", left: "69%", bottom: "15%", size: "7.5cqw", effect: "fade", delay: 1200}
        ],
        6: [
            {file: "timeline/item/fart.png", left: "57%", bottom: "33%", size: "10cqw", effect: "splash"},
            {file: "timeline/item/fart.png", left: "67%", bottom: "37%", size: "10cqw", effect: "splash", delay: 220},
            {file: "timeline/item/fart.png", left: "77%", bottom: "32%", size: "10cqw", effect: "splash", delay: 440}
        ],
        8: [
            {file: "timeline/item/grain.png", left: "55%", bottom: "27%", size: "8.5cqw", effect: "fade"},
            {file: "timeline/item/grain.png", left: "60%", bottom: "27%", size: "8.5cqw", effect: "fade", delay: 400},
            {file: "timeline/item/grain.png", left: "65%", bottom: "27%", size: "8.5cqw", effect: "fade", delay: 800}
        ],
        9: [
            {
                file: "timeline/spill_packet/01.png",
                frames: [2, 3, 4, 5, 6].map(frame => `timeline/spill_packet/${String(frame).padStart(2, "0")}.png`),
                frameDelay: 250,
                frameInterval: 300,
                pauseAtEnd: 500,
                left: "30%",
                bottom: "14%",
                size: "22cqw",
                effect: "fall"
            }
        ],
        11: cowClusterProps,
        19: [
            {
                file: "timeline/item/freezer.png",
                left: "57%",
                bottom: "19%",
                size: "20cqw",
                effect: "fade",
                fadeDuration: 1000
            },
            {file: "timeline/item/ice_flake.png", left: "53%", bottom: "42%", size: "7cqw", effect: "fade", delay: 180},
            {file: "timeline/item/ice_flake.png", left: "72%", bottom: "37%", size: "7cqw", effect: "fade", delay: 360}
        ],
        23: steakProps,
        24: steakProps,
        25: steakProps
    };
    const walkFrames = [4, 5, 6];
    const cowFrames = {
        walking: [1, 2, 3, 4].map(frame => `protein-images/cow/walking/${frame}.png`),
        jumping: [1, 2, 3, 4, 5].map(frame => `protein-images/cow/jumping/${frame}.png`)
    };
    const cowFrameImages = new Map();
    let sceneIndex = 0;
    let lineIndex = 0;
    let busy = false;
    let advanceAllowedAt = 0;
    let walkTimer = null;
    let activeTruck = null;
    let cowFramesReady = null;
    let truckRouteStartViewportFraction = null;
    let timelinePropTimer = null;

    character.style.setProperty("--idle-scale", selectedGuide.idleSprite.scale);
    character.style.setProperty("--idle-left", selectedGuide.idleSprite.left);
    character.style.setProperty("--idle-top", selectedGuide.idleSprite.top);

    function delay(milliseconds) {
        return new Promise(resolve => {
            window.setTimeout(resolve, reducedMotion ? 0 : milliseconds);
        });
    }

    function asset(file) {
        return `assets/${file}`;
    }

    function setCharacterFrame(folder, number) {
        const file = String(number).padStart(2, "0");
        character.src = `${selectedGuide.imagePath}/${folder}/${file}.png`;
    }

    async function turnToFront() {
        for (const frame of [3, 2, 1]) {
            setCharacterFrame("turn and walk", frame);
            await delay(110);
        }
    }

    async function moveTruckToRouteProgress(progress) {
        if (truckRouteStartViewportFraction === null) {
            throw new Error("Cannot move the truck before its route start is recorded.");
        }
        const viewportWidth = document.documentElement.clientWidth;
        const sceneBounds = screen.getBoundingClientRect();
        const startViewportLeft = truckRouteStartViewportFraction * viewportWidth;
        const endViewportLeft = viewportWidth -
            truck.getBoundingClientRect().width -
            placeBack.getBoundingClientRect().width -
            sceneBounds.width * .015;
        const targetViewportLeft = startViewportLeft +
            (endViewportLeft - startViewportLeft) * progress;
        const startLeft = truck.getBoundingClientRect().left - sceneBounds.left;
        const targetLeft = targetViewportLeft - sceneBounds.left;

        await moveTruck(
            [
                {left: `${startLeft}px`, transform: "translateX(0)"},
                {left: `${targetLeft}px`, transform: "translateX(0)"}
            ],
            3200,
            {
                left: `${targetLeft}px`,
                transform: "translateX(0)",
                opacity: "1"
            },
            targetLeft - startLeft
        );
    }

    async function turnAway() {
        for (const frame of [1, 2, 3]) {
            setCharacterFrame("turn and walk", frame);
            await delay(110);
        }
    }

    function startWalking() {
        window.clearInterval(walkTimer);
        let frameIndex = 0;
        const showNextFrame = () => {
            setCharacterFrame("turn and walk", walkFrames[frameIndex]);
            frameIndex = (frameIndex + 1) % walkFrames.length;
        };
        showNextFrame();
        walkTimer = window.setInterval(showNextFrame, 300);
    }

    function stopWalking() {
        window.clearInterval(walkTimer);
        walkTimer = null;
    }

    async function walkInPlace(milliseconds) {
        startWalking();
        await delay(milliseconds);
        stopWalking();
    }

    function travelDuration(milliseconds, distance, speedMultiplier = 1, minimumDuration = 500) {
        if (reducedMotion) {
            return 0;
        }
        return Math.max(
            minimumDuration,
            Math.round(milliseconds * Math.abs(distance) / (1000 * speedMultiplier))
        );
    }

    function viewportEdgeOffset(element, edge) {
        const bounds = element.getBoundingClientRect();
        return edge === "right"
            ? document.documentElement.clientWidth - bounds.left
            : -bounds.right;
    }

    async function move(
        element,
        keyframes,
        milliseconds,
        finalStyles,
        distance,
        speedMultiplier = 1,
        minimumDuration = 500
    ) {
        const movesPosition = keyframes.some(frame =>
            frame.left !== undefined ||
            (typeof frame.transform === "string" && frame.transform.includes("translateX"))
        );
        const duration = movesPosition
            ? travelDuration(
                milliseconds,
                distance || screen.getBoundingClientRect().width,
                speedMultiplier,
                minimumDuration
            )
            : (reducedMotion ? 0 : milliseconds);
        const animation = element.animate(keyframes, {
            duration,
            easing: "linear",
            fill: "forwards"
        });
        await animation.finished;
        Object.assign(element.style, finalStyles);
        animation.cancel();
    }

    async function setImage(element, file, alt) {
        element.src = asset(file);
        element.alt = alt;
        if (element.classList.contains("place")) {
            element.classList.toggle("farm", file.endsWith("_farm.png"));
            element.classList.toggle("conventional-farm", file.endsWith("conventional_farm.png"));
            element.classList.toggle("butcher-shop", file.endsWith("butchershop.png"));
            element.classList.toggle("supermarket", file.endsWith("supermarket.png"));
            element.classList.toggle("distribution-center", file.endsWith("distribution_center.png"));
            element.classList.toggle("home", file.endsWith("home.png"));
        }
        if (typeof element.decode === "function") {
            await element.decode();
        }
    }

    async function setTruck(type) {
        activeTruck = truckSprites[type];
        await setImage(truck, activeTruck.stationary, activeTruck.alt);
    }

    async function moveTruck(keyframes, milliseconds, finalStyles, distance) {
        if (!activeTruck) {
            throw new Error("Cannot move a truck before selecting its sprites.");
        }
        truck.classList.add("is-moving");
        try {
            await setImage(truck, activeTruck.moving, activeTruck.alt);
            await move(truck, keyframes, milliseconds, finalStyles, distance);
        } finally {
            truck.classList.remove("is-moving");
            await setImage(truck, activeTruck.stationary, activeTruck.alt);
        }
    }

    function preloadCowFrames() {
        if (!cowFramesReady) {
            const files = [...cowFrames.walking, ...cowFrames.jumping];
            cowFramesReady = Promise.all(files.map(file => {
                const image = new Image();
                image.src = asset(file);
                cowFrameImages.set(file, image);
                return image.decode();
            }));
        }
        return cowFramesReady;
    }

    function setCowFrame(file) {
        if (!cowFrameImages.has(file)) {
            throw new Error(`Cow animation frame was not preloaded: ${file}`);
        }
        cow.src = asset(file);
    }

    function visibleImageLeftOffset(image, sourceLeft) {
        if (!image.naturalWidth || !image.naturalHeight) {
            throw new Error("Cannot position an image before it has loaded.");
        }
        const bounds = image.getBoundingClientRect();
        const scale = Math.min(
            bounds.width / image.naturalWidth,
            bounds.height / image.naturalHeight
        );
        return (bounds.width - image.naturalWidth * scale) / 2 + sourceLeft * scale;
    }

    function visibleImageRightOffset(image, sourceRight) {
        if (!image.naturalWidth || !image.naturalHeight) {
            throw new Error("Cannot position an image before it has loaded.");
        }
        const bounds = image.getBoundingClientRect();
        const scale = Math.min(
            bounds.width / image.naturalWidth,
            bounds.height / image.naturalHeight
        );
        return (bounds.width - image.naturalWidth * scale) / 2 + sourceRight * scale;
    }

    function positionPlaceAheadOfTruck(place) {
        const sceneBounds = screen.getBoundingClientRect();
        const truckBounds = truck.getBoundingClientRect();
        place.style.left = `${truckBounds.right - sceneBounds.left + sceneBounds.width * .015}px`;
    }

    async function loadFrozenSteakIntoTruck() {
        await setImage(product, "timeline/item/frozen_steak.png", "Frozen steak");
        product.hidden = false;
        product.style.opacity = "1";
        const sceneBounds = screen.getBoundingClientRect();
        const shopBounds = placeBack.getBoundingClientRect();
        const truckBounds = truck.getBoundingClientRect();
        const productWidth = product.getBoundingClientRect().width;
        const startLeft = shopBounds.left - sceneBounds.left +
            shopBounds.width * .68 - productWidth / 2;
        const targetLeft = truckBounds.left - sceneBounds.left +
            truckBounds.width * .36 - productWidth / 2;
        const distance = targetLeft - startLeft;

        product.style.left = `${startLeft}px`;
        product.style.bottom = "23%";
        try {
            await move(
                product,
                [
                    {left: `${startLeft}px`, bottom: "23%", opacity: 1},
                    {
                        left: `${startLeft + distance * .55}px`,
                        bottom: "34%",
                        opacity: 1,
                        offset: .55
                    },
                    {left: `${targetLeft}px`, bottom: "23%", opacity: 0}
                ],
                1600,
                {
                    left: `${targetLeft}px`,
                    bottom: "23%",
                    opacity: "0"
                },
                distance
            );
        } finally {
            product.hidden = true;
        }
    }

    async function animateCows(farm, count, speedMultiplier) {
        await preloadCowFrames();
        const sceneBounds = screen.getBoundingClientRect();
        const farmBounds = farm.getBoundingClientRect();
        const truckBounds = truck.getBoundingClientRect();

        for (let index = 0; index < count; index += 1) {
            cow.hidden = false;
            cow.style.opacity = "1";
            cow.style.bottom = "7.1%";
            setCowFrame(cowFrames.walking[0]);

            const cowWidth = cow.getBoundingClientRect().width;
            const startLeft = farmBounds.left - sceneBounds.left +
                farmBounds.width * (418 / 500) - cowWidth * (417 / 500);
            const truckEntryLeft = truckBounds.left - sceneBounds.left +
                truckBounds.width * .21 - cowWidth * (417 / 500);
            const walkStopLeft = Math.max(startLeft, truckEntryLeft);
            const walkDistance = walkStopLeft - startLeft;
            const jumpDistance = truckBounds.width * .35;
            const jumpEndLeft = walkStopLeft + jumpDistance;
            let frameIndex = 0;
            let cowWalkTimer = null;

            try {
                cow.style.left = `${startLeft}px`;
                if (walkDistance > 1) {
                    const walkDuration = travelDuration(
                        2400,
                        walkDistance,
                        speedMultiplier,
                        100
                    );
                    cowWalkTimer = window.setInterval(() => {
                        frameIndex = (frameIndex + 1) % cowFrames.walking.length;
                        setCowFrame(cowFrames.walking[frameIndex]);
                    }, Math.max(25, walkDuration / cowFrames.walking.length));
                    await move(
                        cow,
                        [{left: `${startLeft}px`}, {left: `${walkStopLeft}px`}],
                        2400,
                        {left: `${walkStopLeft}px`},
                        walkDistance,
                        speedMultiplier,
                        100
                    );
                    window.clearInterval(cowWalkTimer);
                    cowWalkTimer = null;
                }

                const jumpDuration = travelDuration(
                    2400,
                    jumpDistance,
                    speedMultiplier,
                    100
                );
                const jump = move(
                    cow,
                    [
                        {left: `${walkStopLeft}px`, bottom: "7.1%", opacity: 1},
                        {
                            left: `${walkStopLeft + jumpDistance * .55}px`,
                            bottom: "17%",
                            opacity: 1,
                            offset: .45
                        },
                        {left: `${jumpEndLeft}px`, bottom: "7.1%", opacity: 0}
                    ],
                    2400,
                    {
                        left: `${jumpEndLeft}px`,
                        bottom: "7.1%",
                        opacity: "0"
                    },
                    jumpDistance,
                    speedMultiplier,
                    100
                );
                const frameDelay = jumpDuration / cowFrames.jumping.length;
                for (const frame of cowFrames.jumping) {
                    setCowFrame(frame);
                    await delay(frameDelay);
                }
                await jump;
            } finally {
                window.clearInterval(cowWalkTimer);
                cow.hidden = true;
            }

            if (index + 1 < count) {
                await delay(120 / speedMultiplier);
            }
        }
    }

    async function showDialogue(line) {
        const keepSteaks = line >= 24 && line <= 25 && timelineProps.childElementCount > 0;
        if (!keepSteaks) {
            clearTimelineProps();
        }
        const file = `timeline_text/timeline_text/${String(line).padStart(2, "0")}.png`;
        await setImage(dialogue, file, `Dialogue, line ${line}`);
        dialogue.hidden = false;
        status.textContent = `Scene ${sceneIndex + 1}, line ${line}`;
        advanceAllowedAt = protectedDialogueLines.has(line)
            ? performance.now() + protectedLineHoldMs
            : 0;
        if (timelinePropsByLine[line] && !keepSteaks) {
            await delay(600);
            await showTimelineProps(line);
        }
    }

    function clearTimelineProps() {
        window.clearTimeout(timelinePropTimer);
        timelinePropTimer = null;
        timelineProps.replaceChildren();
    }

    function schedulePropFrames(image, item) {
        let frameIndex = 0;
        const scheduleNextFrame = wait => {
            timelinePropTimer = window.setTimeout(() => {
                timelinePropTimer = null;
                if (!image.isConnected) {
                    return;
                }
                image.src = asset(item.frames[frameIndex]);
                frameIndex = (frameIndex + 1) % item.frames.length;
                scheduleNextFrame(
                    frameIndex === 0 ? item.pauseAtEnd : item.frameInterval
                );
            }, wait);
        };
        scheduleNextFrame(item.frameDelay);
    }

    async function showTimelineProps(line) {
        clearTimelineProps();
        const definitions = timelinePropsByLine[line] || [];
        const images = definitions.map(item => {
            const image = document.createElement("img");
            image.className = `timeline-prop${item.effect ? ` timeline-prop-${item.effect}` : ""}`;
            image.src = asset(item.file);
            image.alt = "";
            image.setAttribute("aria-hidden", "true");
            image.style.left = item.left;
            image.style.bottom = item.bottom;
            image.style.width = item.width || item.size;
            image.style.height = item.height || item.size;
            image.style.setProperty("--prop-delay", `${item.delay || 0}ms`);
            image.style.setProperty("--prop-fade-duration", `${item.fadeDuration || 450}ms`);
            return image;
        });
        const sequenceImages = definitions.flatMap(item =>
            (item.frames || []).map(file => {
                const image = new Image();
                image.src = asset(file);
                return image;
            })
        );
        await Promise.all([
            ...images.map(image => image.decode()),
            ...sequenceImages.map(image => image.decode())
        ]);
        timelineProps.replaceChildren(...images);
        definitions.forEach((item, index) => {
            if (!item.frames) {
                return;
            }
            schedulePropFrames(images[index], item);
        });
    }

    async function enterFirstScene() {
        setCharacterFrame("turn and walk", 4);
        const sceneBounds = screen.getBoundingClientRect();
        const frameWidth = characterFrameElement.getBoundingClientRect().width;
        const startLeft = -sceneBounds.left - frameWidth;
        const stopLeft = document.documentElement.clientWidth * .1 - sceneBounds.left;
        const walkDistance = stopLeft - startLeft;
        characterFrameElement.style.left = `${startLeft}px`;
        const arrival = characterFrameElement.animate(
            [{left: `${startLeft}px`}, {left: "calc(50% - 40vw)"}],
            {
                duration: reducedMotion ? 0 : Math.round(walkDistance / 320 * 1000),
                easing: "linear",
                fill: "forwards"
            }
        );
        startWalking();
        await arrival.finished;
        characterFrameElement.style.left = "calc(50% - 40vw)";
        arrival.cancel();
        stopWalking();
        await turnToFront();
    }

    async function enterFarmScene() {
        await turnAway();
        await setImage(placeBack, "timeline/place/local_farm.png", "Local farm");
        placeBack.style.opacity = "1";
        placeBack.style.transform = "none";
        const entryOffset = viewportEdgeOffset(placeBack, "right");
        const entryTransform = `translateX(${entryOffset}px)`;
        const duration = travelDuration(1800, entryOffset, 1.2);
        await Promise.all([
            move(
                placeBack,
                [{transform: entryTransform}, {transform: "translateX(0)"}],
                1800,
                {transform: "translateX(0)", opacity: "1"},
                entryOffset,
                1.2
            ),
            walkInPlace(duration)
        ]);
        await turnToFront();
    }

    async function enterConventionalFarmScene() {
        startWalking();
        const exitOffset = viewportEdgeOffset(placeBack, "left");
        await move(
            placeBack,
            [
                {transform: "translateX(0)", opacity: 1, offset: 0},
                {transform: `translateX(${exitOffset * .48}px)`, opacity: 1, offset: .48},
                {transform: `translateX(${exitOffset * .78}px)`, opacity: 0, offset: .78},
                {transform: `translateX(${exitOffset}px)`, opacity: 0, offset: 1}
            ],
            2100,
            {transform: `translateX(${exitOffset}px)`, opacity: "0"},
            exitOffset,
            1.2
        );
        await setImage(placeBack, "timeline/place/conventional_farm.png", "Conventional farm");
        placeBack.style.transform = "none";
        placeBack.style.opacity = "1";
        const entryOffset = viewportEdgeOffset(placeBack, "right");
        await move(
            placeBack,
            [{transform: `translateX(${entryOffset}px)`}, {transform: "translateX(0)"}],
            1800,
            {transform: "translateX(0)", opacity: "1"},
            entryOffset,
            1.2
        );
        stopWalking();
        await turnToFront();
    }

    async function enterLocalFarmTruckScene() {
        await setImage(placeFront, "timeline/place/local_farm.png", "Local farm");
        placeFront.style.opacity = "0";
        await Promise.all([
            move(
                placeFront,
                [
                    {transform: "scale(.78)", opacity: 0},
                    {transform: "scale(1)", opacity: 1}
                ],
                900,
                {transform: "scale(1)", opacity: "1"}
            ),
            move(
                placeBack,
                [{opacity: 1}, {opacity: 0}],
                900,
                {opacity: "0"}
            )
        ]);
        await setTruck("blue");
        truck.style.transform = "none";
        truck.style.opacity = "1";
        const entryOffset = viewportEdgeOffset(truck, "right");
        await moveTruck(
            [{transform: `translateX(${entryOffset}px)`}, {transform: "translateX(0)"}],
            1600,
            {transform: "translateX(0)", opacity: "1"},
            entryOffset
        );
        await animateCows(placeFront, 2, 1);
    }

    async function enterTruckComparisonScene() {
        const exitOffset = viewportEdgeOffset(truck, "right");
        await moveTruck(
            [{transform: "translateX(0)"}, {transform: `translateX(${exitOffset}px)`}],
            1600,
            {transform: `translateX(${exitOffset}px)`, opacity: "0"},
            exitOffset
        );
        await Promise.all([
            move(
                placeBack,
                [
                    {transform: "scale(.78)", opacity: 0},
                    {transform: "scale(1)", opacity: 1}
                ],
                1000,
                {transform: "scale(1)", opacity: "1"}
            ),
            move(
                placeFront,
                [{opacity: 1}, {opacity: 0}],
                700,
                {opacity: "0"}
            )
        ]);
        await setTruck("red");
        truck.style.transform = "none";
        truck.style.opacity = "1";
        const entryOffset = viewportEdgeOffset(truck, "right");
        await moveTruck(
            [{transform: `translateX(${entryOffset}px)`}, {transform: "translateX(0)"}],
            1700,
            {transform: "translateX(0)", opacity: "1"},
            entryOffset
        );
        await animateCows(placeBack, 6, 2);
    }

    async function enterButcherShopScene() {
        const sceneBounds = screen.getBoundingClientRect();
        const truckBounds = truck.getBoundingClientRect();
        const characterBounds = characterFrameElement.getBoundingClientRect();
        const truckStartLeft = truckBounds.left - sceneBounds.left;
        const truckStopLeft = characterBounds.right - sceneBounds.left +
            sceneBounds.width * .015 - visibleImageLeftOffset(truck, 21);
        const truckTravelDistance = truckStopLeft - truckStartLeft;
        const farmExitOffset = viewportEdgeOffset(placeBack, "left");
        const leaveFarm = move(
            placeBack,
            [
                {transform: "translateX(0)", opacity: 1},
                {transform: `translateX(${farmExitOffset}px)`, opacity: 0}
            ],
            2200,
            {transform: `translateX(${farmExitOffset}px)`, opacity: "0"},
            farmExitOffset,
            1.2
        );
        const truckMotion = moveTruck(
            [
                {left: `${truckStartLeft}px`, transform: "translateX(0)"},
                {left: `${truckStopLeft}px`, transform: "translateX(0)"}
            ],
            2200,
            {
                left: `${truckStopLeft}px`,
                transform: "translateX(0)",
                opacity: "1"
            },
            truckTravelDistance
        );
        await Promise.all([leaveFarm, truckMotion]);
        await setImage(placeBack, "timeline/place/butchershop.png", "Butcher shop");
        placeBack.style.transform = "none";
        placeBack.style.opacity = "1";
        const shopEntryOffset = viewportEdgeOffset(placeBack, "right");
        await move(
            placeBack,
            [{transform: `translateX(${shopEntryOffset}px)`}, {transform: "translateX(0)"}],
            1700,
            {transform: "translateX(0)", opacity: "1"},
            shopEntryOffset
        );
        const truckAtShopStartLeft = truck.getBoundingClientRect().left - sceneBounds.left;
        const shopBounds = placeBack.getBoundingClientRect();
        const truckShopLeft = shopBounds.left - sceneBounds.left +
            visibleImageLeftOffset(placeBack, 83) - sceneBounds.width * .015 -
            visibleImageRightOffset(truck, 678);
        await moveTruck(
            [
                {left: `${truckAtShopStartLeft}px`, transform: "translateX(0)"},
                {left: `${truckShopLeft}px`, transform: "translateX(0)"}
            ],
            1800,
            {
                left: `${truckShopLeft}px`,
                transform: "translateX(0)",
                opacity: "1"
            },
            truckShopLeft - truckAtShopStartLeft
        );
        await new Promise(resolve => window.setTimeout(resolve, 1000));
        await move(truck, [{opacity: 1}, {opacity: 0}], 500, {opacity: "0"});
        truck.style.left = "var(--truck-stop-x)";
        await move(truck, [{opacity: 0}, {opacity: 1}], 1200, {opacity: "1"});
        for (let steak = 0; steak < 3; steak += 1) {
            await loadFrozenSteakIntoTruck();
            if (steak < 2) {
                await delay(180);
            }
        }
    }

    async function fadeInPlace(place, file, alt) {
        await setImage(place, file, alt);
        positionPlaceAheadOfTruck(place);
        place.style.transform = "none";
        place.style.opacity = "0";
        await move(
            place,
            [
                {transform: "scale(.78)", opacity: 0},
                {transform: "scale(1)", opacity: 1}
            ],
            900,
            {transform: "scale(1)", opacity: "1"}
        );
    }

    async function enterSupermarketScene() {
        await move(placeBack, [{opacity: 1}, {opacity: 0}], 700, {opacity: "0"});
        await setImage(placeBack, "timeline/place/supermarket.png", "Supermarket");
        placeBack.style.transform = "none";
        placeBack.style.opacity = "0";

        const sceneBounds = screen.getBoundingClientRect();
        const characterBounds = characterFrameElement.getBoundingClientRect();
        const truckBounds = truck.getBoundingClientRect();
        const startLeft = truckBounds.left - sceneBounds.left;
        const startWidth = truckBounds.width;
        const startHeight = truckBounds.height;

        truck.classList.add("is-mini");
        const miniBounds = truck.getBoundingClientRect();
        const targetLeft = characterBounds.right - sceneBounds.left +
            sceneBounds.width * .015 - visibleImageLeftOffset(truck, 21);
        await move(
            truck,
            [
                {
                    left: `${startLeft}px`,
                    width: `${startWidth}px`,
                    height: `${startHeight}px`,
                    bottom: "9%"
                },
                {
                    left: `${targetLeft}px`,
                    width: `${miniBounds.width}px`,
                    height: `${miniBounds.height}px`,
                    bottom: "12.7%"
                }
            ],
            1600,
            {left: `${targetLeft}px`},
            targetLeft - startLeft
        );

        const viewportWidth = document.documentElement.clientWidth;
        if (!viewportWidth) {
            throw new Error("Cannot mark the truck route without a viewport width.");
        }
        truckRouteStartViewportFraction = truck.getBoundingClientRect().left / viewportWidth;
        await new Promise(resolve => window.setTimeout(resolve, 2000));
        await moveTruckToRouteProgress(.3);
        await fadeInPlace(placeBack, "timeline/place/supermarket.png", "Supermarket");
    }

    async function enterDistributionCenterScene() {
        await moveTruckToRouteProgress(.6);
        await fadeInPlace(placeFront, "timeline/place/distribution_center.png", "Distribution center");
    }

    async function enterFinalStoreScene() {
        await moveTruckToRouteProgress(1);
        await fadeInPlace(placeEnd, "timeline/place/supermarket.png", "Supermarket");
    }

    async function enterHomeScene() {
        const sceneBounds = screen.getBoundingClientRect();
        const truckStartLeft = truck.getBoundingClientRect().left - sceneBounds.left;
        const truckEndLeft = document.documentElement.clientWidth - sceneBounds.left;
        await Promise.all([
            moveTruck(
                [
                    {left: `${truckStartLeft}px`, transform: "translateX(0)"},
                    {left: `${truckEndLeft}px`, transform: "translateX(0)"}
                ],
                3200,
                {
                    left: `${truckEndLeft}px`,
                    transform: "translateX(0)",
                    opacity: "0"
                },
                truckEndLeft - truckStartLeft
            ),
            move(placeBack, [{opacity: 1}, {opacity: 0}], 700, {opacity: "0"}),
            move(placeFront, [{opacity: 1}, {opacity: 0}], 700, {opacity: "0"}),
            move(placeEnd, [{opacity: 1}, {opacity: 0}], 700, {opacity: "0"})
        ]);
        await new Promise(resolve => window.setTimeout(resolve, 1000));

        await setImage(placeBack, "timeline/place/home.png", "Home");
        placeBack.style.removeProperty("left");
        placeBack.style.transform = "none";
        placeBack.style.opacity = "0";
        const houseEntryOffset = viewportEdgeOffset(placeBack, "right");
        const characterBounds = characterFrameElement.getBoundingClientRect();
        const characterStartLeft = characterBounds.left - sceneBounds.left;
        const characterStopLeft = document.documentElement.clientWidth * .25 - sceneBounds.left;
        startWalking();
        try {
            await Promise.all([
                move(
                    placeBack,
                    [{transform: `translateX(${houseEntryOffset}px)`}, {transform: "translateX(0)"}],
                    1700,
                    {transform: "translateX(0)", opacity: "1"},
                    houseEntryOffset
                ),
                move(
                    characterFrameElement,
                    [{left: `${characterStartLeft}px`}, {left: `${characterStopLeft}px`}],
                    3200,
                    {left: `${characterStopLeft}px`},
                    characterStopLeft - characterStartLeft
                )
            ]);
        } finally {
            stopWalking();
        }
        await turnToFront();
    }

    async function enterClosingMessageScene() {
        await turnToFront();
        screen.classList.add("is-closeup");
        characterFrameElement.classList.add("is-closeup");
        characterFrameElement.style.removeProperty("left");
        characterFrameElement.style.opacity = "0";
        clearTimelineProps();
        await Promise.all([
            move(
                characterFrameElement,
                [{opacity: 0}, {opacity: 1}],
                1800,
                {opacity: "1"}
            ),
            move(placeBack, [{opacity: 1}, {opacity: 0}], 1800, {opacity: "0"})
        ]);
        await delay(500);
    }

    async function enterScene(index) {
        const scenes = [
            enterFirstScene,
            enterFarmScene,
            enterConventionalFarmScene,
            enterLocalFarmTruckScene,
            enterTruckComparisonScene,
            enterButcherShopScene,
            enterSupermarketScene,
            enterDistributionCenterScene,
            enterFinalStoreScene,
            enterHomeScene,
            enterClosingMessageScene
        ];
        await scenes[index]();
    }

    async function advance() {
        if (busy || sceneIndex >= sceneLines.length || performance.now() < advanceAllowedAt) {
            return;
        }
        busy = true;
        try {
            const lines = sceneLines[sceneIndex];
            if (lineIndex + 1 < lines.length) {
                lineIndex += 1;
                await showDialogue(lines[lineIndex]);
            } else {
                sceneIndex += 1;
                lineIndex = 0;
                if (sceneIndex === sceneLines.length) {
                    status.textContent = "The beef journey is complete. The character is facing forward.";
                    completionMessage.hidden = false;
                    completionActions.scrollIntoView({
                        behavior: reducedMotion ? "auto" : "smooth",
                        block: "center"
                    });
                    return;
                }
                dialogue.hidden = true;
                await enterScene(sceneIndex);
                await showDialogue(sceneLines[sceneIndex][0]);
            }
        } finally {
            busy = false;
        }
    }

    screen.addEventListener("click", advance);
    screen.addEventListener("keydown", event => {
        if (event.target === screen && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            advance();
        }
    });

    (async () => {
        await enterFirstScene();
        await showDialogue(sceneLines[0][0]);
    })();
})();
