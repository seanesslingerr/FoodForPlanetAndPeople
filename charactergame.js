const FINAL_SCORE = 341.46;
const classes = Array.from(
    {length: 4},
    (_, index) => FINAL_SCORE * (index + 1) / 4
);
// Split each background class into two tree bands; scene indexing caps at seven images.
const half_classes = Array.from(
    {length: 8},
    (_, index) => FINAL_SCORE * (index + 1) / 8
);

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
            sprite.src = `${this.image_path}/walk_${file}.png`;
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
    }

    async start_game() {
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
        document.getElementById("dialogue").hidden = true;
        await this.character.walk(2);
        this.category_index = index;
        this.dialogue_index = 1;
        this.character.say(`${this.protein_order[index]}/01.png`);
    }

    async walkAndShowNextLine(protein) {
        document.getElementById("dialogue").hidden = true;
        await this.character.walk(1);
        this.dialogue_index++;
        const file = String(this.dialogue_index).padStart(2, "0");
        this.character.say(`${protein}/${file}.png`);
    }

    async applyProteinChoice(deltaKg) {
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
            this.showNextCategory(nextCategoryIndex);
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

    showNextCategory(index) {
        if (index < this.protein_order.length) {
            this.category_index = index;
            this.dialogue_index = 1;
            this.character.say(`${this.protein_order[index]}/01.png`);
        } else {
            this.finish();
        }
    }

    finish() {
        this.finished = true;
        this.screen.setAttribute("aria-label", "Story complete.");
    }

    update_score(score) {
        this.character.set_score(score);
        return {
            backgroundShift: this.character.shifted_class(),
            treeShift: this.character.shifted_halfclass()
        };
    }
}


// Initialize character
const character = new Character(
    "Hero",
    99.54,
    "assets/Hero"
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
