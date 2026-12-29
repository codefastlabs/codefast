/**
 * Lists what a form sends. A browser tells of it with an event, which jsdom leaves out.
 */
function gatherFormData(form: HTMLFormElement): Array<[string, FormDataEntryValue]> {
  const formData = new FormData(form);

  form.dispatchEvent(Object.assign(new Event("formdata", { bubbles: true }), { formData }));

  return [...formData];
}

export { gatherFormData };
