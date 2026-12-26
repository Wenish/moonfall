// Not in the game's code, so it also works while that downloads, or if it can't. And not in the page, where Discord doesn't allow it
const loading = document.getElementById("loading");
function loadingFailed() {
  loading.classList.add("failed");
  loading.querySelector(".status").textContent = "The café couldn't open";
  loading.querySelector("button").hidden = false;
}
addEventListener("error", (e) => { if (e.target.tagName === "SCRIPT") { loadingFailed(); } }, true);
requestAnimationFrame(() => requestAnimationFrame(() => { if (!loading.style.length) { loading.style.setProperty("--progress", 0.35); } }));
loading.querySelector("button").addEventListener("click", () => location.reload());
