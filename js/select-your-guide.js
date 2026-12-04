const guideCards = Array.from(document.querySelectorAll(".guide-card"));
const followGuideButton = document.getElementById("followGuide");
const selectionHint = document.getElementById("guideSelectionHint");
const guideCharacters = window.GUIDE_SELECTION.characters;
const journeyRoutes = {
  beginning: "html/protein-ranking-game.html",
  "my-food-our-world": "pixelgame.html",
  "farm-to-table": "html/beef-timeline.html"
};
const journey = new URLSearchParams(window.location.search).get("journey");
const hasJourneyRoute = Object.prototype.hasOwnProperty.call(journeyRoutes, journey);
const journeyDestination = hasJourneyRoute ? journeyRoutes[journey] : journeyRoutes.beginning;
const guideBackLink = document.querySelector(".guide-selection-actions .ghost");
if (hasJourneyRoute) {
  guideBackLink.href = "select-journey.html";
}
let selectedGuideId = window.GUIDE_SELECTION.getSelectedId();
let hoveredGuideId = null;

function renderGuideSelection() {
  for (const card of guideCards) {
    const guideId = card.dataset.guide;
    const selected = guideId === selectedGuideId;
    const image = card.querySelector("img");
    const showHoverImage = selected || (!selectedGuideId &&
      (guideId === hoveredGuideId || card.matches(":focus-visible")));

    card.setAttribute("aria-pressed", String(selected));
    image.src = `assets/player_cards/${guideId}-${showHoverImage ? "hover" : "normal"}.png`;
  }

  followGuideButton.disabled = selectedGuideId === null;
  selectionHint.textContent = selectedGuideId === null
    ? "Select a guide to continue. Select them again to deselect."
    : `${guideCharacters[selectedGuideId].name} is selected.`;
}

for (const card of guideCards) {
  const guideId = card.dataset.guide;
  card.addEventListener("pointerenter", () => {
    hoveredGuideId = guideId;
    renderGuideSelection();
  });
  card.addEventListener("pointerleave", () => {
    if (hoveredGuideId === guideId) {
      hoveredGuideId = null;
    }
    renderGuideSelection();
  });
  card.addEventListener("focus", renderGuideSelection);
  card.addEventListener("blur", renderGuideSelection);
  card.addEventListener("click", () => {
    selectedGuideId = selectedGuideId === guideId ? null : guideId;

    if (selectedGuideId === null) {
      localStorage.removeItem(window.GUIDE_SELECTION.storageKey);
    } else {
      localStorage.setItem(window.GUIDE_SELECTION.storageKey, selectedGuideId);
    }

    renderGuideSelection();
  });
}

followGuideButton.addEventListener("click", () => {
  if (selectedGuideId !== null) {
    window.location.href = journeyDestination;
  }
});

renderGuideSelection();
