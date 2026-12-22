// Contact: a "Copy address" button next to the mailto link.

export function initContact() {
  const button = document.getElementById("copy-email");
  const status = document.getElementById("copy-status");
  if (!button) return;

  const email = button.dataset.email;
  const label = button.textContent;
  button.hidden = false;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      return true;
    } catch (e) {
      // Older browsers: copy through a temporary text field.
      const field = document.createElement("textarea");
      field.value = email;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      field.remove();
      return ok;
    }
  };

  let timer;
  button.addEventListener("click", async () => {
    const ok = await copy();
    button.textContent = ok ? "Copied" : "Copy failed, use the link";
    if (status) status.textContent = ok ? "Email address copied to the clipboard." : "Could not copy the address.";
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.textContent = label;
      if (status) status.textContent = "";
    }, 2200);
  });
}
