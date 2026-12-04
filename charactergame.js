const FINAL_SCORE = 341.46;
const PROTEIN_ITEM_REVEAL_DELAY_MS = 1000;
const classes = Array.from(
    {length: 4},
    (_, index) => FINAL_SCORE * (index + 1) / 4
);
// Split each background class into two tree bands; scene indexing caps at seven images.
const half_classes = Array.from(
    {length: 8},
    (_, index) => FINAL_SCORE * (index + 1) / 8
);
const PROTEIN_ITEM_CONFIG = {
    Beef: {
        file: "cow/cow.png",
        itemWidth: "47cqw",
        poofWidth: "44.8cqw",
        centerX: "47cqw",
        centerY: "73%",
        poofOffsetX: -2.4,
        poofOffsetY: -0.52
    },
    Chicken: {
        file: "chicken.png",
        itemWidth: "60cqw",
        poofWidth: "23.8cqw",
        centerX: "calc(37cqw + 25px)",
        centerY: "calc(58% - 25px)",
        poofOffsetX: -1.92,
        poofOffsetY: 2.64
    },
    Dairy: {
        file: "milk.png",
        itemWidth: "35cqw",
        poofWidth: "36.4cqw",
        centerX: "calc(37cqw + 25px)",
        centerY: "calc(58% - 25px)",
        poofOffsetX: -0.45,
        poofOffsetY: -0.87
    },
    Eggs: {
        file: "eggs.png",
        itemWidth: "19cqw",
        poofWidth: "21cqw",
        centerX: "calc(37cqw + 25px)",
        centerY: "calc(58% - 25px)",
        poofOffsetX: -0.55,
        poofOffsetY: 0.44
    },
    Legumes: {
        file: "legumes.png",
        itemWidth: "30cqw",
        poofWidth: "22.4cqw",
        centerX: "calc(37cqw + 25px)",
        centerY: "calc(58% - 25px)",
        poofOffsetX: -0.3,
        poofOffsetY: 0.68
    },
    Nuts: {
        file: "nuts.png",
        itemWidth: "19cqw",
        poofWidth: "21cqw",
        centerX: "calc(37cqw + 25px)",
        centerY: "calc(58% - 25px)",
        poofOffsetX: -0.72,
        poofOffsetY: -0.17
    },
    Pork: {
        file: "pig.png",
        itemWidth: "38cqw",
        poofWidth: "29.4cqw",
        centerX: "41cqw",
        centerY: "77%",
        poofOffsetX: -1.06,
        poofOffsetY: 1.44
    },
    Tofu: {
        file: "tofu.png",
        itemWidth: "29cqw",
        poofWidth: "21cqw",
        centerX: "calc(37cqw + 25px)",
        centerY: "calc(58% - 25px)",
        poofOffsetX: -0.1,
        poofOffsetY: 0.66
    }
};

function getClassIndex(score, thresholds, maxIndex) {
    return Math.min(
        thresholds.filter(value => score >= value).length,
        maxIndex
    );
}

function getBackgroundTransitionLines(fromIndex, toIndex) {
    const lines = [];
    const direction = Math.sign(toIndex - fromIndex);

    for (let index = fromIndex; index !== toIndex; index += direction) {
        const line = direction > 0 ? index * 2 + 3 : index * 2;
        lines.push(`Character lines/${String(line).padStart(2, "0")}.png`);
    }

    return lines;
}

class Character {
    constructor(name, score, imagePath) {
        this.name = name;
        this.emission_score = score;
        this.previous_score = score;
        this.image_path = imagePath;
        this.frame = 1;
        this.walk_interval = null;
    }

    // Display a dialogue image
    say(file) {
        const path = `assets/text/${file}`;
        const dialogue = document.getElementById("dialogue");
        dialogue.src = path;
        dialogue.hidden = false;
        return path;
    }

    // Walk for a fixed duration, then return to the idle pose.
    walk(seconds) {
        const sprite = document.getElementById("character");
        window.clearInterval(this.walk_interval);
        this.frame = 1;

        const showFrame = () => {
            const file = String(this.frame).padStart(2, "0");
            sprite.src = `${this.image_path}/walk forward/${file}.png`;
            this.frame = this.frame % 4 + 1;
        };

        showFrame();
        return new Promise(resolve => {
            this.walk_interval = window.setInterval(showFrame, 200);
            window.setTimeout(() => {
                window.clearInterval(this.walk_interval);
                this.walk_interval = null;
                sprite.src = `${this.image_path}/original.png`;
                resolve();
            }, seconds * 1000);
        });
    }

    // Determine if emission class changed
    shifted_class() {
        return this.check_shift(classes, 3);
    }

    // Determine if emission half-class changed
    shifted_halfclass() {
        return this.check_shift(half_classes, 6);
    }

    // Return direction of class change
    check_shift(thresholds, maxIndex) {
        return getClassIndex(this.emission_score, thresholds, maxIndex) -
            getClassIndex(this.previous_score, thresholds, maxIndex);
    }

    get_class_index(thresholds, maxIndex) {
        return getClassIndex(this.emission_score, thresholds, maxIndex);
    }

    get_score() {
        return this.emission_score;
    }

    set_score(score) {
        this.previous_score = this.emission_score;
        this.emission_score = score;
    }

    get_name() {
        return this.name;
    }

    get_image_path() {
        return this.image_path;
    }
}


class Scene {
    constructor(name, images, index = 0) {
        this.name = name;
        this.images = images;
        this.index = index;
        this.image_path = images[index];
    }

    set_index(index) {
        this.index = Math.max(0, Math.min(this.images.length - 1, index));
        this.image_path = this.images[this.index];
    }

    async change(direction) {
        const nextIndex = Math.max(
            0,
            Math.min(this.images.length - 1, this.index + direction)
        );
        if (nextIndex === this.index) {
            return;
        }

        const image = document.getElementById(this.name);
        const gameBounds = document.getElementById("game").getBoundingClientRect();
        const imageBounds = image.getBoundingClientRect();
        // Map each layer's bounds onto one shared screen-space wipe.
        const revealStart = Math.max(
            0,
            Math.min(1, (imageBounds.left - gameBounds.left) / gameBounds.width)
        );
        const revealEnd = Math.max(
            revealStart,
            Math.min(1, (imageBounds.right - gameBounds.left) / gameBounds.width)
        );
        const overlay = image.cloneNode();
        const computedStyle = window.getComputedStyle(image);
        overlay.removeAttribute("id");
        overlay.setAttribute("aria-hidden", "true");
        overlay.src = this.images[nextIndex];
        for (const property of ["left", "right", "top", "bottom", "width", "height"]) {
            overlay.style[property] = computedStyle[property];
        }
        overlay.style.position = computedStyle.position;
        overlay.style.clipPath = "inset(0 100% 0 0)";
        if (typeof overlay.decode === "function") {
            await overlay.decode();
        }
        image.after(overlay);

        const reveal = overlay.animate(
            [
                {clipPath: "inset(0 100% 0 0)", offset: 0},
                {clipPath: "inset(0 100% 0 0)", offset: revealStart},
                {clipPath: "inset(0 0 0 0)", offset: revealEnd},
                {clipPath: "inset(0 0 0 0)", offset: 1}
            ],
            {duration: 1000, easing: "linear"}
        );
        await reveal.finished;
        this.set_index(nextIndex);
        this.display();
        reveal.cancel();
        overlay.remove();
    }

    display() {
        document.getElementById(this.name).src =
            this.image_path;
    }
}


class Game {
    constructor(character, tree, backdrop) {
        this.character = character;
        this.tree = tree;
        this.backdrop = backdrop;
        this.protein_item = document.getElementById("protein-item");
        this.protein_poof = document.getElementById("protein-poof");
        this.protein_poof_sequence = 0;
        this.dialogue_index = 0;
        this.proteins = {
            Beef: 4,
            Chicken: 3,
            Dairy: 3,
            Eggs: 3,
            Legumes: 4,
            Nuts: 4,
            Pork: 2,
            Tofu: 4
        };
        this.protein_order = Object.keys(this.proteins);
        this.category_index = -1;
        this.screen = document.getElementById("game");
        this.awaiting_input = false;
        this.finished = false;
        this.pending_transition = null;
        this.end_choice_handled = false;
    }

    async start_game() {
        this.hideProteinItem();
        this.backdrop.set_index(
            this.character.get_class_index(classes, this.backdrop.images.length - 1)
        );
        this.tree.set_index(
            this.character.get_class_index(half_classes, this.tree.images.length - 1)
        );
        this.tree.display();
        this.backdrop.display();

        const dialogue = document.getElementById("dialogue");
        dialogue.hidden = true;
        this.screen.addEventListener("click", () => this.advance());
        this.screen.addEventListener("keydown", event => {
            if (event.target === this.screen && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                this.advance();
            }
        });

        await this.character.walk(4);
        this.character.say("Character lines/01.png");
        this.awaiting_input = true;
    }

    async advance() {
        if (!this.awaiting_input || this.finished) {
            return;
        }

        this.awaiting_input = false;

        if (this.pending_transition) {
            await this.advanceBackgroundTransition();
        } else if (this.category_index < 0) {
            await this.walkToCategory(0);
        } else {
            const protein = this.protein_order[this.category_index];
            if (this.dialogue_index < this.proteins[protein]) {
                await this.walkAndShowNextLine(protein);
            } else {
                const {deltaKg} = await popupSlider(protein, 420);
                await this.applyProteinChoice(deltaKg);
            }
        }

        if (!this.finished && !this.pending_transition) {
            this.awaiting_input = true;
        }
    }

    async walkToCategory(index) {
        this.hideProteinItem();
        document.getElementById("dialogue").hidden = true;
        await this.character.walk(2);
        this.category_index = index;
        this.dialogue_index = 1;
        const protein = this.protein_order[index];
        this.character.say(`${protein}/01.png`);
        await this.showProteinItemAfterDialogue(protein);
    }

    async walkAndShowNextLine(protein) {
        document.getElementById("dialogue").hidden = true;
        await this.character.walk(1);
        this.dialogue_index++;
        const file = String(this.dialogue_index).padStart(2, "0");
        this.character.say(`${protein}/${file}.png`);
    }

    async applyProteinChoice(deltaKg) {
        this.hideProteinItem();
        this.awaiting_input = false;
        const nextScore = Math.max(
            0,
            Math.min(FINAL_SCORE, this.character.get_score() + deltaKg)
        );
        const previousBackgroundIndex = this.backdrop.index;
        const {backgroundShift, treeShift} = this.update_score(nextScore);
        const nextCategoryIndex = this.category_index + 1;

        if (backgroundShift !== 0) {
            const nextBackgroundIndex = previousBackgroundIndex + backgroundShift;
            document.getElementById("dialogue").hidden = true;
            await Promise.all([
                this.backdrop.change(backgroundShift),
                this.tree.change(treeShift)
            ]);
            await new Promise(resolve => window.setTimeout(resolve, 1000));
            this.pending_transition = {
                lines: getBackgroundTransitionLines(
                    previousBackgroundIndex,
                    nextBackgroundIndex
                ),
                line_index: 0,
                next_category_index: nextCategoryIndex
            };
            this.character.say(this.pending_transition.lines[0]);
            this.awaiting_input = true;
            return;
        }

        if (treeShift !== 0) {
            document.getElementById("dialogue").hidden = true;
            await Promise.all([
                this.character.walk(4),
                this.tree.change(treeShift)
            ]);
            await this.showNextCategory(nextCategoryIndex);
            return;
        }

        if (nextCategoryIndex < this.protein_order.length) {
            await this.walkToCategory(nextCategoryIndex);
        } else {
            this.finish();
        }
    }

    async advanceBackgroundTransition() {
        const transition = this.pending_transition;
        transition.line_index++;

        if (transition.line_index < transition.lines.length) {
            this.character.say(transition.lines[transition.line_index]);
            this.awaiting_input = true;
            return;
        }

        this.pending_transition = null;
        if (transition.next_category_index < this.protein_order.length) {
            await this.walkToCategory(transition.next_category_index);
        } else {
            this.finish();
        }
    }

    async showNextCategory(index) {
        if (index < this.protein_order.length) {
            this.category_index = index;
            this.dialogue_index = 1;
            const protein = this.protein_order[index];
            this.character.say(`${protein}/01.png`);
            await this.showProteinItemAfterDialogue(protein);
        } else {
            this.finish();
        }
    }

    finish() {
        this.hideProteinItem();
        this.finished = true;
        this.screen.setAttribute("aria-label", "Story complete. Choose whether to adjust your choices.");
        const endingLine = String(11 - this.backdrop.index).padStart(2, "0");
        this.character.say(`Character lines/${endingLine}.png`);
        window.setTimeout(() => this.showEndChoices(), 2000);
    }

    showEndChoices() {
        if (this.end_choice_handled || document.getElementById("end-choice-buttons")) {
            return;
        }

        const choices = document.createElement("div");
        choices.id = "end-choice-buttons";
        choices.setAttribute("role", "group");
        choices.setAttribute("aria-label", "Would you like to adjust your choices?");

        for (const choice of [
            {id: "yes", label: "Yes", normal: "Yes.png", hover: "hover_yes.png"},
            {id: "no", label: "No", normal: "No.png", hover: "hover_no.png"}
        ]) {
            const button = document.createElement("button");
            button.type = "button";
            button.setAttribute("aria-label", choice.label);
            const image = document.createElement("img");
            image.src = `assets/text/Buttons/${choice.normal}`;
            image.alt = "";
            button.appendChild(image);

            const showHoverImage = () => {
                image.src = `assets/text/Buttons/${choice.hover}`;
            };
            const showNormalImage = () => {
                image.src = `assets/text/Buttons/${choice.normal}`;
            };
            button.addEventListener("pointerenter", showHoverImage);
            button.addEventListener("pointerleave", showNormalImage);
            button.addEventListener("focus", showHoverImage);
            button.addEventListener("blur", showNormalImage);
            button.addEventListener("click", () => this.resolveEndChoice(choice.id));
            choices.appendChild(button);
        }

        this.screen.appendChild(choices);
        choices.querySelector("button").focus();
    }

    resolveEndChoice(choice) {
        if (this.end_choice_handled) {
            return;
        }
        this.end_choice_handled = true;

        const choices = document.getElementById("end-choice-buttons");
        if (choices) {
            choices.remove();
        }

        if (choice === "yes") {
            document.getElementById("dialogue").hidden = true;
            this.showChoiceReview();
        } else {
            const continueButton = this.createContinueButton();
            this.appendContinueButton(continueButton);
            this.revealContinueButton(continueButton);

        }
    }

    showChoiceReview() {
        const startingScore = this.character.get_score();
        const startingChoices = {...proteinChoices};
        showCombinedProteinSliders(choices => {
            const change = Object.entries(proteinBaselines).reduce(
                (total, [protein, baseline]) => {
                    const initialAmount = startingChoices[protein] ?? 0;
                    const selectedAmount = choices[protein] ?? 0;
                    return total +
                        (selectedAmount - initialAmount) * baseline.kgPer100g / 100;
                },
                0
            );
            const score = Math.max(0, Math.min(FINAL_SCORE, startingScore + change));
            this.character.set_score(score);

            this.backdrop.set_index(
                this.character.get_class_index(classes, this.backdrop.images.length - 1)
            );
            this.tree.set_index(
                this.character.get_class_index(half_classes, this.tree.images.length - 1)
            );
            this.backdrop.display();
            this.tree.display();
        });

        const continueButton = this.createContinueButton();

        continueButton.hidden = true;

        this.appendContinueButton(continueButton);

        window.setTimeout(() => {
            if (continueButton.isConnected) {
                this.revealContinueButton(continueButton);
            }

        }, 2000);
    }

    createContinueButton() {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "journey-continue";
        button.textContent = "Continue our journey";
        button.addEventListener("click", () => {
            window.location.href = "html/protein-ranking-game.html";
        });
        return button;
    }


    appendContinueButton(button) {
        const parent = this.screen.parentElement;
        const anchor = parent && parent.classList.contains("game-stage")
            ? parent
            : this.screen;
        anchor.insertAdjacentElement("afterend", button);
    }

    async showProteinItemAfterDialogue(protein) {
        await new Promise(resolve => {
            window.setTimeout(resolve, PROTEIN_ITEM_REVEAL_DELAY_MS);
        });
        await this.poofProtein(protein);
    }

    async poofProtein(protein) {
        const sequence = ++this.protein_poof_sequence;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const itemImage = PROTEIN_ITEM_CONFIG[protein];
        const frames = reducedMotion
            ? [4, 8]
            : Array.from({length: 8}, (_, index) => index + 1);
        const frameDuration = reducedMotion ? 80 : 85;

        this.protein_item.style.setProperty("--protein-item-width", itemImage.itemWidth);
        this.protein_poof.style.setProperty("--protein-poof-width", itemImage.poofWidth);
        this.protein_item.style.setProperty("--protein-item-center-x", itemImage.centerX);
        this.protein_item.style.setProperty("--protein-item-center-y", itemImage.centerY);
        const poofCenter = (center, offset) =>
            `calc(${center} ${offset < 0 ? "-" : "+"} ${Math.abs(offset)}cqw)`;
        this.protein_poof.style.setProperty(
            "--protein-poof-center-x",
            poofCenter(itemImage.centerX, itemImage.poofOffsetX)
        );
        this.protein_poof.style.setProperty(
            "--protein-poof-center-y",
            poofCenter(itemImage.centerY, itemImage.poofOffsetY)
        );
        this.protein_item.classList.remove("is-visible");
        this.protein_poof.classList.remove("is-fading", "is-visible");
        this.protein_poof.src = `assets/poof/${frames[0]}.png`;
        this.protein_poof.classList.add("is-visible");

        for (let index = 0; index < frames.length; index++) {
            const frame = frames[index];
            if (sequence !== this.protein_poof_sequence) {
                return;
            }
            if (index > 0) {
                this.protein_poof.src = `assets/poof/${frame}.png`;
            }
            if (frame === 4) {
                this.protein_item.src = `assets/protein-images/${itemImage.file}`;
                this.protein_item.classList.add("is-visible");
            }
            const holdDuration = frame === 4 && !reducedMotion
                ? 300
                : frameDuration;
            await new Promise(resolve => window.setTimeout(resolve, holdDuration));
        }

        if (sequence !== this.protein_poof_sequence) {
            return;
        }
        this.protein_poof.classList.add("is-fading");
        await new Promise(resolve => window.setTimeout(resolve, 220));
        if (sequence === this.protein_poof_sequence) {
            this.protein_poof.classList.remove("is-fading", "is-visible");
        }
    }

    hideProteinItem() {
        this.protein_poof_sequence++;
        this.protein_item.classList.remove("is-visible");
        this.protein_poof.classList.remove("is-fading", "is-visible");
    }

    revealContinueButton(button) {
        button.hidden = false;
        button.focus({preventScroll: true});
        button.scrollIntoView({behavior: "smooth", block: "center", inline: "nearest"});
    }

    update_score(score) {
        this.character.set_score(score);
        return {
            backgroundShift: this.character.shifted_class(),
            treeShift: this.character.shifted_halfclass()
        };
    }
}


// Initialize the selected guide; scores always begin at the shared baseline.
const selectedGuide = window.GUIDE_SELECTION.getSelectedCharacter();
const characterSprite = document.getElementById("character");
characterSprite.style.setProperty("--idle-scale", selectedGuide.idleSprite.scale);
characterSprite.style.setProperty("--idle-left", selectedGuide.idleSprite.left);
characterSprite.style.setProperty("--idle-top", selectedGuide.idleSprite.top);
const character = new Character(
    selectedGuide.name,
    window.GUIDE_SELECTION.defaultScore,
    selectedGuide.imagePath
);


// Initialize tree (healthy to unhealthy)
const tree = new Scene("tree", [
    "assets/Tree/01.png",
    "assets/Tree/02.png",
    "assets/Tree/03.png",
    "assets/Tree/04.png",
    "assets/Tree/05.png",
    "assets/Tree/06.png",
    "assets/Tree/07.png"
]);


// Initialize background (healthy to unhealthy)
const backdrop = new Scene("backdrop", [
    "assets/full_background_variants/01.png",
    "assets/full_background_variants/02.png",
    "assets/full_background_variants/03.png",
    "assets/full_background_variants/04.png"
]);


// Initialize game
const game = new Game(character, tree, backdrop);

game.start_game();
