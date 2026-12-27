// Native dialog provides focus trapping, Escape and focus restoration.
export function confirmAction(
  message: string,
  action: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "card decision";
    dialog.setAttribute("aria-label", message);
    const text = document.createElement("p");
    text.textContent = message;
    const form = document.createElement("form");
    form.method = "dialog";
    for (const label of ["Cancel", action]) {
      const button = document.createElement("button");
      button.value = label;
      button.textContent = label;
      button.className = label === action ? "btn" : "quiet";
      form.append(button);
    }
    dialog.append(text, form);
    document.body.append(dialog);
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === action);
    };
    dialog.showModal();
  });
}
