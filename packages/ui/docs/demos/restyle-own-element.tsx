import { buttonVariants } from "@codefast/ui/variants/button";

export default function RestyleOwnElement() {
  return (
    <a className={buttonVariants({ className: "rounded-full", variant: "outline" })} download href="/llms.txt">
      Download the page list
    </a>
  );
}
