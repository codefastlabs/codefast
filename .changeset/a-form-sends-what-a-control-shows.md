---
"@codefast/ui": patch
---

`Checkbox`, `Switch` and the items of the radio and checkbox groups send what they show after Back, and after a reload
in Firefox. On a page from a server, the browser put the earlier pick into their hidden field alone, so the form sent a
value that nobody saw.
