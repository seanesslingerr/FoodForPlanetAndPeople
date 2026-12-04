window.GUIDE_SELECTION = Object.freeze({
  storageKey: "selectedGuide",
  defaultScore: 99.54,
  defaultId: "h",
  characters: Object.freeze({
    // Preserve each idle sprite's proportions while aligning it with walk frames.
    h: Object.freeze({
      name: "Hero",
      imagePath: "assets/characters/Hero",
      idleSprite: Object.freeze({scale: 0.59238, left: "-74.492%", top: "-3.623%"})
    }),
    p: Object.freeze({
      name: "Pirate",
      imagePath: "assets/characters/Pirate",
      idleSprite: Object.freeze({scale: 0.61782, left: "-75.010%", top: "-10.040%"})
    }),
    w: Object.freeze({
      name: "Witch",
      imagePath: "assets/characters/Witch",
      idleSprite: Object.freeze({scale: 0.59416, left: "-78.826%", top: "-7.246%"})
    }),
    r: Object.freeze({
      name: "Robber",
      imagePath: "assets/characters/Robber",
      idleSprite: Object.freeze({scale: 0.60632, left: "-69.660%", top: "-10.287%"})
    })
  }),
  getSelectedId() {
    const savedId = localStorage.getItem(this.storageKey);
    return Object.prototype.hasOwnProperty.call(this.characters, savedId)
      ? savedId
      : null;
  },
  getSelectedCharacter() {
    const selectedId = this.getSelectedId() || this.defaultId;
    return this.characters[selectedId];
  }
});
