// pattern: imperative shell
// The copy-link buttons beside section headings (layout.js writes them; hidden without JavaScript)
{
  const status = document.querySelector(".copy-status");
  let timer;

  document.addEventListener("click", async (e) => {
    const heading = e.target.closest(".h-link")?.parentElement;
    if (!heading) return;
    clearTimeout(timer);
    status.textContent = ""; // so a second click is announced again
    try {
      await navigator.clipboard.writeText(new URL(`#${heading.id}`, location.href).href);
      status.textContent = "Link copied.";
    } catch {
      history.replaceState(history.state, "", `#${heading.id}`);
      status.textContent = "Couldn't copy the link. Copy it from the address bar.";
    }
    timer = setTimeout(() => {
      status.textContent = "";
    }, 5000);
  });
}
