// pattern: imperative shell
// Section headings link to themselves, with a copy-link button: not in the build, where search and "On this page" read plain headings
{
  const status = Object.assign(document.createElement("p"), { className: "copy-status" });
  status.setAttribute("role", "status");
  document.body.append(status);
  let timer;

  const copyLink = async (id) => {
    clearTimeout(timer);
    status.textContent = ""; // so a second click is announced again
    try {
      await navigator.clipboard.writeText(new URL(`#${id}`, location.href).href);
      status.textContent = "Link copied.";
    } catch {
      history.replaceState(history.state, "", `#${id}`);
      status.textContent = "Couldn't copy the link. Copy it from the address bar.";
    }
    timer = setTimeout(() => {
      status.textContent = "";
    }, 5000);
  };

  for (const heading of document.querySelectorAll("main article :is(h2,h3)[id]")) {
    // a heading that already holds a link (a session, a page's name) can't be one too
    const text = document.createElement(heading.querySelector("a") ? "span" : "a");
    if (text.tagName === "A") text.href = `#${heading.id}`;
    text.id = `${heading.id}-text`;
    text.className = "h-text";
    text.append(...heading.childNodes);
    const button = document.createElement("button");
    button.type = "button";
    button.id = `${heading.id}-copy`;
    button.className = "h-link";
    button.setAttribute("aria-label", "Copy link to section:");
    button.setAttribute("aria-labelledby", `${button.id} ${text.id}`);
    button.innerHTML = '<svg class="i" aria-hidden="true" focusable="false"><use href="#i-link"/></svg>';
    button.addEventListener("click", () => copyLink(heading.id));
    // the heading, and what it names, are read out by this text alone, without the button's name
    for (const el of [heading, ...document.querySelectorAll(`[aria-labelledby="${heading.id}"]`)])
      el.setAttribute("aria-labelledby", text.id);
    heading.append(text, button);
  }
}
