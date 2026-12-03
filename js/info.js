const sections = [...document.querySelectorAll(".protein-dropdown")];
const progressButtons = [...document.querySelectorAll(".progress-track button")];
const PROTEINS = ["Beef", "Cheese", "Pork", "Chicken", "Eggs", "Tofu", "Peas", "Nuts"];
const saved = JSON.parse(localStorage.getItem("proteinProfile") || "{}");
const weight = Number.isFinite(saved.weight) ? saved.weight : 0.5;
const savedChoices = Object.fromEntries(Object.entries(saved.choices || {}).map(([name, choice]) => [
  name, choice === "no" ? "already" : choice
]));
const profile = {
  planetScore: Number.isFinite(saved.planetScore) ? saved.planetScore : Math.round((1-weight)*100),
  choices: savedChoices
};
const choiceDeltas = {yes:5, already:0, no:-5};

function renderProgress() {
  progressButtons.forEach(button => {
    const protein = document.getElementById(button.dataset.target).dataset.protein;
    const complete = Boolean(profile.choices[protein]);
    button.setAttribute("aria-current", String(complete));
    button.setAttribute("aria-label", `${protein}${complete ? " completed" : ""}`);
  });
  sections.forEach(section => {
    section.querySelector(".protein-status").textContent = profile.choices[section.dataset.protein] ? "Complete" : "";
  });
}

progressButtons.forEach(button => {
  button.addEventListener("click", () => {
    const dropdown = document.getElementById(button.dataset.target);
    dropdown.open = true;
    dropdown.querySelector("summary").focus();
  });
});

function saveProfile() {
  localStorage.setItem("proteinProfile", JSON.stringify({
    weight, planetScore:profile.planetScore, choices:profile.choices, completed:true
  }));
}

function renderReview() {
  const planetScore = Math.round(profile.planetScore);
  document.getElementById("planet-score").textContent = `${planetScore}%`;
  document.getElementById("protein-score").textContent = `${100 - planetScore}%`;
  document.querySelectorAll(".choice-status").forEach(status => {
    status.textContent = scoreSummary();
  });
  document.getElementById("review-list").innerHTML = PROTEINS
    .filter(protein => profile.choices[protein])
    .map(protein => {
      const choice = profile.choices[protein];
      const label = choice === "yes" ? "Yes, I would" :
        choice === "already" ? "I already do" : "No";
      return `<li><b>${protein}</b><span>${label}</span></li>`;
    })
    .join("") || "<li><span>No changes selected yet.</span></li>";
}

function scoreSummary() {
  const planetScore = Math.round(profile.planetScore);
  return `Protein score: ${100 - planetScore}% · Planet score: ${planetScore}%.`;
}

document.querySelectorAll(".choice").forEach(choice => {
  const section = choice.closest(".protein-dropdown");
  const name = section.dataset.protein;
  choice.querySelectorAll("[data-choice]").forEach(button => {
    button.addEventListener("click", () => {
      const previous = profile.choices[name];
      profile.choices[name] = button.dataset.choice;
      const delta = choiceDeltas[button.dataset.choice] - (choiceDeltas[previous] || 0);
      profile.planetScore = Math.max(0, Math.min(100, profile.planetScore + delta));
      choice.querySelectorAll("[data-choice]").forEach(item => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      saveProfile();
      renderReview();
      renderProgress();
    });
  });
  const savedChoice = profile.choices[name];
  if (savedChoice) {
    choice.querySelector(`[data-choice="${savedChoice}"]`).setAttribute("aria-pressed", "true");
  }
});

renderReview();
renderProgress();
