let currentProtein;
let proteinChoices = {};
let activeSlider;
const proteinBaselines = {
    Beef: {dailyGrams: 20, kgPer100g: 49.889668},
    Chicken: {dailyGrams: 20, kgPer100g: 5.698614},
    Dairy: {dailyGrams: 15, kgPer100g: 10.82},
    Eggs: {dailyGrams: 10, kgPer100g: 4.208724},
    Legumes: {dailyGrams: 10, kgPer100g: 0.836058},
    Nuts: {dailyGrams: 5, kgPer100g: 0.26},
    Pork: {dailyGrams: 10, kgPer100g: 7.61},
    Tofu: {dailyGrams: 10, kgPer100g: 1.98}
};

function popupSlider(protein, max = 420) {
    if (!proteinBaselines[protein]) {
        throw new Error(`No emissions baseline is defined for ${protein}.`);
    }

    currentProtein = protein;
    const initialValue = proteinChoices[protein] ?? 0;
    const returnFocus = document.activeElement;
    const overlay = document.createElement("div");
    overlay.id = "protein-slider-overlay";
    overlay.innerHTML = `
        <section id="protein-slider" role="dialog" aria-modal="false" aria-labelledby="slider-title">
            <h2 id="slider-title">How much ${protein} do you eat in a week?</h2>
            <div class="slider-controls">
                <span class="slider-end">0 g</span>
                <input id="amount" type="range" min="0" max="${max}" step="1" value="${initialValue}" aria-label="Grams of ${protein} eaten per week" aria-describedby="emission-difference">
                <span class="slider-end">${max} g</span>
                <output id="amount-value" for="amount">${initialValue} g/week</output>
            </div>
            <div class="slider-footer">
                <p id="emission-difference" aria-live="polite"></p>
                <button id="slider-submit" type="button">Continue</button>
            </div>
        </section>`;
    document.getElementById("game").appendChild(overlay);

    const input = overlay.querySelector("#amount");
    const output = overlay.querySelector("#amount-value");
    const difference = overlay.querySelector("#emission-difference");
    activeSlider = {protein, input, output, difference, overlay, returnFocus};
    input.addEventListener("input", updateSlider);
    overlay.querySelector("#slider-submit").addEventListener("click", submitSlider);
    updateSlider();
    input.focus();

    return new Promise(resolve => {
        activeSlider.resolve = resolve;
    });
}

function updateSlider() {
    if (!activeSlider) {
        return;
    }

    const {input, output, difference, protein} = activeSlider;
    const {dailyGrams, kgPer100g} = proteinBaselines[protein];
    const selectedWeeklyKg = Number(input.value) * kgPer100g / 100;
    const averageWeeklyKg = dailyGrams * kgPer100g / 100 * 7;
    const delta = selectedWeeklyKg - averageWeeklyKg;

    output.textContent = `${input.value} g/week`;
    difference.textContent = Math.abs(delta) < 0.000001
        ? "No change vs. the average American"
        : `${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(2)} kg CO₂e/week vs. the average American`;
}

function submitSlider() {
    if (!activeSlider) {
        return;
    }

    const {protein, input, overlay, returnFocus, resolve} = activeSlider;
    const amount = Number(input.value);
    const {dailyGrams, kgPer100g} = proteinBaselines[protein];
    const weeklyKg = amount * kgPer100g / 100;
    const baselineWeeklyKg = dailyGrams * kgPer100g / 100 * 7;
    proteinChoices[protein] = amount;
    activeSlider = null;
    overlay.remove();
    returnFocus.focus();
    resolve({amount, deltaKg: weeklyKg - baselineWeeklyKg});
}