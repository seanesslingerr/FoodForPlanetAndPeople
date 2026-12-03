const savedTheme = localStorage.getItem("theme");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

document.documentElement.dataset.theme =
  savedTheme === "light" || savedTheme === "dark" ? savedTheme : systemTheme;
