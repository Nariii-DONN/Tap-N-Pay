try {
  var savedTheme = localStorage.getItem("tapnrate-theme");
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme =
    savedTheme === "dark" || savedTheme === "light" ? savedTheme : prefersDark ? "dark" : "light";
} catch (e) {}
