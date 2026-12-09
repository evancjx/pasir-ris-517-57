(() => {
  const viewer = document.querySelector(".viewer");
  if (!viewer || typeof viewer.showModal !== "function") return;

  const image = document.getElementById("viewer-image");
  const title = document.getElementById("viewer-title");
  const file = document.getElementById("viewer-file");
  let opener;

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-title]");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    const reference = link.closest("figure").querySelector("img");
    image.alt = reference.alt;
    image.width = reference.width && Number(reference.getAttribute("width"));
    image.height = reference.height && Number(reference.getAttribute("height"));
    image.src = link.href;
    title.textContent = link.dataset.title;
    file.href = link.href;
    viewer.showModal();
  });

  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    // A queued close event can arrive after another image has opened.
    if (viewer.open) return;
    image.removeAttribute("src");
    if (opener) opener.focus({ preventScroll: true });
  });
})();
