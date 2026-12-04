const guideCards = Array.from(document.querySelectorAll(".guide-card"));
const followGuideButton = document.getElementById("followGuide");
const selectionHint = document.getElementById("guideSelectionHint");
const guideCharacters = window.GUIDE_SELECTION.characters;
let selectedGuideId = window.GUIDE_SELECTION.getSelectedId();

function renderGuideSelection() {
  for (const card of guideCards) {
    const guideId = card.dataset.guide;
    const selected = guideId === selectedGuideId;
    const image = card.querySelector("img");
    const showHoverImage = selected ||
      (!selectedGuideId && card.matches(":hover, :focus-visible"));

    card.setAttribute("aria-pressed", String(selected));
    image.src = `assets/player_cards/${guideId}-${showHoverImage ? "hover" : "normal"}.png`;
  }

  followGuideButton.disabled = selectedGuideId === null;
  selectionHint.textContent = selectedGuideId === null
    ? "Select a guide to continue. Select them again to deselect."
    : `${guideCharacters[selectedGuideId].name} is selected.`;
}

for (const card of guideCards) {
  card.addEventListener("pointerenter", renderGuideSelection);
  card.addEventListener("pointerleave", renderGuideSelection);
  card.addEventListener("focus", renderGuideSelection);
  card.addEventListener("blur", renderGuideSelection);
  card.addEventListener("click", () => {
    const guideId = card.dataset.guide;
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
    window.location.href = "html/protein-ranking-game.html";
  }
});

renderGuideSelection();
